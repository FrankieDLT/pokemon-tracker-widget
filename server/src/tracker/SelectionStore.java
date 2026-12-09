package tracker;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Ordered, duplicate-free list of selected Pokemon ids, persisted to disk. */
public final class SelectionStore {
    private final Path file;
    private final List<Integer> ids = new ArrayList<>();

    public SelectionStore(Path file) {
        this.file = file;
        load();
    }

    public synchronized boolean add(int id) {
        if (ids.contains(id)) return false;
        ids.add(id);
        save();
        return true;
    }

    public synchronized boolean remove(int id) {
        boolean removed = ids.remove(Integer.valueOf(id));
        if (removed) save();
        return removed;
    }

    /** Replaces the whole list, keeping the given order and dropping duplicates. */
    public synchronized void replaceAll(List<Integer> newIds) {
        ids.clear();
        for (Integer id : newIds) {
            if (!ids.contains(id)) ids.add(id);
        }
        save();
    }

    public synchronized String toJson() {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < ids.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(ids.get(i));
        }
        return sb.append(']').toString();
    }

    private void load() {
        try {
            if (!Files.exists(file)) return;
            String text = Files.readString(file, StandardCharsets.UTF_8);
            Matcher m = Pattern.compile("\\d+").matcher(text);
            while (m.find()) {
                int id = Integer.parseInt(m.group());
                if (!ids.contains(id)) ids.add(id);
            }
        } catch (IOException e) {
            System.err.println("Could not read selection: " + e.getMessage());
        }
    }

    private void save() {
        try {
            Files.createDirectories(file.getParent());
            Files.writeString(file, toJson(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            System.err.println("Could not save selection: " + e.getMessage());
        }
    }
}
