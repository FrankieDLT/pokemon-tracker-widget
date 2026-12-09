package tracker;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/** The board (ordered Pokemon and separators) as a JSON array, persisted to disk. */
public final class SelectionStore {
    private final Path file;
    private String json = "[]";

    public SelectionStore(Path file) {
        this.file = file;
        load();
    }

    public synchronized void replace(String newJson) {
        json = newJson;
        save();
    }

    public synchronized String toJson() {
        return json;
    }

    private void load() {
        try {
            if (!Files.exists(file)) return;
            String text = Files.readString(file, StandardCharsets.UTF_8).replace("\r", "").replace("\n", "").trim();
            if (text.startsWith("[") && text.endsWith("]")) json = text;
        } catch (IOException e) {
            System.err.println("Could not read selection: " + e.getMessage());
        }
    }

    private void save() {
        try {
            Files.createDirectories(file.getParent());
            Files.writeString(file, json, StandardCharsets.UTF_8);
        } catch (IOException e) {
            System.err.println("Could not save selection: " + e.getMessage());
        }
    }
}
