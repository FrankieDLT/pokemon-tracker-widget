package tracker;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class Main {
    private static final Map<String, String> MIME = Map.of(
            "html", "text/html; charset=utf-8",
            "css", "text/css; charset=utf-8",
            "js", "text/javascript; charset=utf-8",
            "map", "application/json",
            "png", "image/png",
            "svg", "image/svg+xml",
            "ico", "image/x-icon");

    private static final Pattern ID_BODY = Pattern.compile("\"id\"\\s*:\\s*(\\d+)");

    private static final Pattern IDS_BODY = Pattern.compile("\"ids\"\\s*:\\s*\\[([\\d\\s,]*)]");
    private static final Pattern NUMBER = Pattern.compile("\\d+");
    private static final int MAX_EXPORT_BYTES = 1_000_000;

    private final Path webRoot;
    private final PokemonService pokemon;
    private final SelectionStore selection;
    private final EventHub hub = new EventHub();

    private Main(Path webRoot, Path dataDir) {
        this.webRoot = webRoot.toAbsolutePath().normalize();
        this.pokemon = new PokemonService(dataDir.resolve("pokemon-cache.json"));
        this.selection = new SelectionStore(dataDir.resolve("selection.json"));
    }

    public static void main(String[] args) throws IOException {
        int port = 17777;
        String envPort = System.getenv("PORT");
        if (args.length > 0) port = Integer.parseInt(args[0]);
        else if (envPort != null && !envPort.isBlank()) port = Integer.parseInt(envPort);

        Main app = new Main(Path.of("web", "public"), Path.of("data"));
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), port), 0);
        server.createContext("/api/events", app::handleEvents);
        server.createContext("/api/pokemon", app::handlePokemon);
        server.createContext("/api/selection", app::handleSelection);
        server.createContext("/api/export", app::handleExport);
        server.createContext("/", app::handleStatic);
        server.setExecutor(Executors.newCachedThreadPool());
        server.start();
        System.out.println("Pokemon tracker widget running at http://localhost:" + port + "/");
    }

    private void handleEvents(HttpExchange ex) throws IOException {
        hub.subscribe(ex, selection.toJson());
    }

    private void handlePokemon(HttpExchange ex) throws IOException {
        try {
            reply(ex, 200, "application/json; charset=utf-8", pokemon.listJson());
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            reply(ex, 502, "application/json", "{\"error\":\"Could not load Pokemon list: " + e.getMessage().replace('"', '\'') + "\"}");
        }
    }

    private void handleSelection(HttpExchange ex) throws IOException {
        String method = ex.getRequestMethod();
        String path = ex.getRequestURI().getPath();
        String rest = path.substring("/api/selection".length());
        try {
            if (method.equals("GET") && rest.isEmpty()) {
                reply(ex, 200, "application/json", selection.toJson());
            } else if (method.equals("POST") && rest.isEmpty()) {
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Matcher m = ID_BODY.matcher(body);
                if (!m.find()) { reply(ex, 400, "application/json", "{\"error\":\"id required\"}"); return; }
                if (selection.add(Integer.parseInt(m.group(1)))) hub.broadcastSelection(selection.toJson());
                reply(ex, 200, "application/json", selection.toJson());
            } else if (method.equals("PUT") && rest.isEmpty()) {
                String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                Matcher m = IDS_BODY.matcher(body);
                if (!m.find()) { reply(ex, 400, "application/json", "{\"error\":\"ids required\"}"); return; }
                List<Integer> ids = new ArrayList<>();
                Matcher n = NUMBER.matcher(m.group(1));
                while (n.find()) ids.add(Integer.parseInt(n.group()));
                selection.replaceAll(ids);
                hub.broadcastSelection(selection.toJson());
                reply(ex, 200, "application/json", selection.toJson());
            } else if (method.equals("DELETE") && rest.matches("/\\d+")) {
                if (selection.remove(Integer.parseInt(rest.substring(1)))) hub.broadcastSelection(selection.toJson());
                reply(ex, 200, "application/json", selection.toJson());
            } else {
                reply(ex, 404, "application/json", "{\"error\":\"not found\"}");
            }
        } catch (NumberFormatException e) {
            reply(ex, 400, "application/json", "{\"error\":\"bad id\"}");
        }
    }

    /** Saves the list sent by the widget into the user's Downloads folder. */
    private void handleExport(HttpExchange ex) throws IOException {
        if (!ex.getRequestMethod().equals("POST")) {
            reply(ex, 405, "application/json", "{\"error\":\"method not allowed\"}");
            return;
        }
        // Requiring a JSON content type stops other websites from writing files through this endpoint.
        String type = ex.getRequestHeaders().getFirst("Content-Type");
        if (type == null || !type.startsWith("application/json")) {
            reply(ex, 415, "application/json", "{\"error\":\"JSON required\"}");
            return;
        }
        byte[] body = ex.getRequestBody().readNBytes(MAX_EXPORT_BYTES + 1);
        if (body.length == 0 || body.length > MAX_EXPORT_BYTES || body[0] != '{') {
            reply(ex, 400, "application/json", "{\"error\":\"bad export\"}");
            return;
        }
        try {
            Path dir = Path.of(System.getProperty("user.home"), "Downloads");
            Files.createDirectories(dir);
            String base = "pokemon-list-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm-ss"));
            Path file = dir.resolve(base + ".json");
            for (int i = 2; Files.exists(file); i++) file = dir.resolve(base + "-" + i + ".json");
            Files.write(file, body, StandardOpenOption.CREATE_NEW);
            String escaped = file.toString().replace("\\", "\\\\").replace("\"", "\\\"");
            reply(ex, 200, "application/json; charset=utf-8", "{\"file\":\"" + escaped + "\"}");
        } catch (IOException e) {
            System.err.println("Could not export list: " + e.getMessage());
            reply(ex, 500, "application/json", "{\"error\":\"could not write file\"}");
        }
    }

    private void handleStatic(HttpExchange ex) throws IOException {
        String path = ex.getRequestURI().getPath();
        if (path.equals("/")) path = "/index.html";
        Path file = webRoot.resolve(path.substring(1)).normalize();
        if (!file.startsWith(webRoot) || !Files.isRegularFile(file)) {
            reply(ex, 404, "text/plain", "Not found");
            return;
        }
        String name = file.getFileName().toString();
        String type = MIME.getOrDefault(name.substring(name.lastIndexOf('.') + 1), "application/octet-stream");
        byte[] bytes = Files.readAllBytes(file);
        ex.getResponseHeaders().set("Content-Type", type);
        ex.getResponseHeaders().set("Cache-Control", "no-cache");
        ex.sendResponseHeaders(200, bytes.length);
        try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
    }

    private static void reply(HttpExchange ex, int status, String type, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", type);
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) { os.write(bytes); }
    }
}
