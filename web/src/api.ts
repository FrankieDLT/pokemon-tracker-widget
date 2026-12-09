export interface Pokemon {
  id: number;
  name: string;
  image: string;
}

export interface PokemonItem {
  type: "pokemon";
  id: number;
}

export interface SeparatorItem {
  type: "separator";
  key: string;
  label: string;
  color: string;
}

/** One entry of the board, in display order. */
export type Item = PokemonItem | SeparatorItem;

export const DEFAULT_COLOR = "#ffcb05";
export const MAX_LABEL = 40;

export const itemKey = (item: Item): string => (item.type === "pokemon" ? `p${item.id}` : `s${item.key}`);

export function newSeparator(label: unknown, color: unknown, key?: unknown): SeparatorItem {
  return {
    type: "separator",
    key: typeof key === "string" && key ? key : Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    label: typeof label === "string" ? label.trim().slice(0, MAX_LABEL) : "",
    color: typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) ? color : DEFAULT_COLOR,
  };
}

/** Turns stored data into board items, dropping anything invalid. Bare numbers are the old format. */
export function normalizeItems(raw: unknown, byId: Map<number, Pokemon>): Item[] {
  const items = new Map<string, Item>();
  for (const entry of Array.isArray(raw) ? (raw as unknown[]) : []) {
    const e = (typeof entry === "number" ? { type: "pokemon", id: entry } : entry) as
      | { type?: unknown; id?: unknown; key?: unknown; label?: unknown; color?: unknown }
      | null;
    let item: Item;
    if (e?.type === "separator") item = newSeparator(e.label, e.color, e.key);
    else if (e?.type === "pokemon" && typeof e.id === "number" && byId.has(e.id)) item = { type: "pokemon", id: e.id };
    else continue;
    items.set(itemKey(item), item);
  }
  return [...items.values()];
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const getPokemon = (): Promise<Pokemon[]> =>
  fetch("/api/pokemon").then((r) => json<Pokemon[]>(r));

export const getItems = (): Promise<unknown> =>
  fetch("/api/selection").then((r) => json<unknown>(r));

export const saveItems = (items: Item[]): Promise<unknown> =>
  fetch("/api/selection", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(items),
  }).then((r) => json<unknown>(r));

/** Writes the list to the Downloads folder and resolves with the saved file path. */
export const exportList = (body: string): Promise<string> =>
  fetch("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  })
    .then((r) => json<{ file: string }>(r))
    .then((r) => r.file);

/** Subscribes to board changes pushed by the server (keeps overlay and dock in sync). */
export function onItemsEvents(handler: (raw: unknown) => void): void {
  const es = new EventSource("/api/events");
  es.addEventListener("selection", (e) => handler(JSON.parse((e as MessageEvent).data)));
}

export function prettyName(name: string): string {
  return name
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

/** Smaller sprite used if the official artwork fails to load. */
export const fallbackImage = (id: number): string =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
