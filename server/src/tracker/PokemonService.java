package tracker;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Loads the Pokemon list from the public PokeAPI (https://pokeapi.co), caches it on disk
 * and exposes it as JSON: [{"id":25,"name":"pikachu","image":"..."}].
 */
public final class PokemonService {
    private static final String LIST_URL = "https://pokeapi.co/api/v2/pokemon?limit=2000";
    private static final String ART_URL =
            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";
    private static final Pattern ENTRY =
            Pattern.compile("\"name\"\\s*:\\s*\"([^\"]+)\"\\s*,\\s*\"url\"\\s*:\\s*\"[^\"]*/pokemon/(\\d+)/?\"");

    private final Path cacheFile;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private volatile String json;

    public PokemonService(Path cacheFile) {
        this.cacheFile = cacheFile;
    }

    /** Returns the cached JSON list, fetching it on first use. */
    public synchronized String listJson() throws IOException, InterruptedException {
        if (json != null) return json;
        if (Files.exists(cacheFile)) {
            String cached = Files.readString(cacheFile, StandardCharsets.UTF_8);
            if (cached.length() > 100) return json = cached;
        }
        return json = fetch();
    }

    private String fetch() throws IOException, InterruptedException {
        HttpRequest req = HttpRequest.newBuilder(URI.create(LIST_URL))
                .timeout(Duration.ofSeconds(30)).GET().build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (res.statusCode() != 200) throw new IOException("PokeAPI returned HTTP " + res.statusCode());

        StringBuilder sb = new StringBuilder("[");
        Matcher m = ENTRY.matcher(res.body());
        boolean first = true;
        while (m.find()) {
            if (!first) sb.append(',');
            first = false;
            String id = m.group(2);
            sb.append("{\"id\":").append(id)
              .append(",\"name\":\"").append(m.group(1)).append("\"")
              .append(",\"image\":\"").append(ART_URL).append(id).append(".png\"}");
        }
        sb.append(']');
        if (first) throw new IOException("PokeAPI response had no entries");

        Files.createDirectories(cacheFile.getParent());
        Files.writeString(cacheFile, sb.toString(), StandardCharsets.UTF_8);
        return sb.toString();
    }
}
