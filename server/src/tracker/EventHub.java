package tracker;

import com.sun.net.httpserver.HttpExchange;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/** Server-Sent Events hub: keeps all open widgets in sync. */
public final class EventHub {
    private final List<OutputStream> clients = new CopyOnWriteArrayList<>();
    private final ScheduledExecutorService heartbeat = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "sse-heartbeat");
        t.setDaemon(true);
        return t;
    });

    public EventHub() {
        heartbeat.scheduleAtFixedRate(() -> send(": ping\n\n"), 15, 15, TimeUnit.SECONDS);
    }

    /** Opens the SSE stream; the exchange stays open until the client disconnects. */
    public void subscribe(HttpExchange ex, String initialJson) throws IOException {
        ex.getResponseHeaders().set("Content-Type", "text/event-stream; charset=utf-8");
        ex.getResponseHeaders().set("Cache-Control", "no-cache");
        ex.getResponseHeaders().set("Connection", "keep-alive");
        ex.sendResponseHeaders(200, 0);
        OutputStream out = ex.getResponseBody();
        clients.add(out);
        write(out, "event: selection\ndata: " + initialJson + "\n\n");
    }

    public void broadcastSelection(String json) {
        send("event: selection\ndata: " + json + "\n\n");
    }

    private void send(String payload) {
        for (OutputStream out : clients) write(out, payload);
    }

    private void write(OutputStream out, String payload) {
        try {
            out.write(payload.getBytes(StandardCharsets.UTF_8));
            out.flush();
        } catch (IOException e) {
            clients.remove(out);
            try { out.close(); } catch (IOException ignored) { }
        }
    }
}
