import { Item, itemKey, newSeparator, Pokemon } from "./api.js";

/** Serialises the board, in display order, to the export file format. */
export function buildExport(items: Item[], byId: Map<number, Pokemon>): string {
  return JSON.stringify(
    {
      app: "pokemon-tracker",
      version: 2,
      exportedAt: new Date().toISOString(),
      items: items.map((item) =>
        item.type === "pokemon"
          ? { type: item.type, id: item.id, name: byId.get(item.id)?.name }
          : { type: item.type, label: item.label, color: item.color },
      ),
    },
    null,
    2,
  );
}

/**
 * Reads an export file (version 2 with separators, or version 1), or a plain array of
 * ids, names or {id, name} objects. Throws if the text is not JSON or holds no list.
 */
export function parseImport(text: string, all: Pokemon[]): { items: Item[]; unknown: number } {
  const data: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
  const file = data as { items?: unknown; pokemon?: unknown } | null;
  const entries = Array.isArray(data) ? data : (file?.items ?? file?.pokemon);
  if (!Array.isArray(entries)) throw new Error("No Pokémon list in file");

  const knownIds = new Set(all.map((p) => p.id));
  const idByName = new Map(all.map((p) => [p.name, p.id]));
  const items = new Map<string, Item>();
  let unknown = 0;

  for (const entry of entries as unknown[]) {
    const { type, id, name, label, color } =
      typeof entry === "object" && entry !== null
        ? (entry as { type?: unknown; id?: unknown; name?: unknown; label?: unknown; color?: unknown })
        : { type: undefined, id: entry, name: entry, label: undefined, color: undefined };

    let item: Item;
    if (type === "separator") {
      item = newSeparator(label, color);
    } else {
      let found: number | undefined;
      if (typeof id === "number" && knownIds.has(id)) found = id;
      else if (typeof name === "string") found = idByName.get(name.trim().toLowerCase().replace(/\s+/g, "-"));
      if (found === undefined) {
        unknown++;
        continue;
      }
      item = { type: "pokemon", id: found };
    }
    items.set(itemKey(item), item);
  }
  return { items: [...items.values()], unknown };
}
