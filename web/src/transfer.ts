import type { Pokemon } from "./api.js";

/** Serialises the selected ids, in board order, to the export file format. */
export function buildExport(ids: number[], byId: Map<number, Pokemon>): string {
  return JSON.stringify(
    {
      app: "pokemon-tracker",
      version: 1,
      exportedAt: new Date().toISOString(),
      pokemon: ids.map((id) => ({ id, name: byId.get(id)?.name })),
    },
    null,
    2,
  );
}

/**
 * Reads an export file, or a plain array of ids, names or {id, name} objects.
 * Throws if the text is not JSON or holds no list.
 */
export function parseImport(text: string, all: Pokemon[]): { ids: number[]; unknown: number } {
  const data: unknown = JSON.parse(text.replace(/^﻿/, ""));
  const entries = Array.isArray(data) ? data : (data as { pokemon?: unknown } | null)?.pokemon;
  if (!Array.isArray(entries)) throw new Error("No Pokémon list in file");

  const knownIds = new Set(all.map((p) => p.id));
  const idByName = new Map(all.map((p) => [p.name, p.id]));
  const ids = new Set<number>();
  let unknown = 0;

  for (const entry of entries as unknown[]) {
    const { id, name } =
      typeof entry === "object" && entry !== null
        ? (entry as { id?: unknown; name?: unknown })
        : { id: entry, name: entry };
    let found: number | undefined;
    if (typeof id === "number" && knownIds.has(id)) found = id;
    else if (typeof name === "string") found = idByName.get(name.trim().toLowerCase().replace(/\s+/g, "-"));

    if (found === undefined) unknown++;
    else ids.add(found);
  }
  return { ids: [...ids], unknown };
}
