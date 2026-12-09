export interface Pokemon {
  id: number;
  name: string;
  image: string;
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const getPokemon = (): Promise<Pokemon[]> =>
  fetch("/api/pokemon").then((r) => json<Pokemon[]>(r));

export const getSelection = (): Promise<number[]> =>
  fetch("/api/selection").then((r) => json<number[]>(r));

export const addSelection = (id: number): Promise<number[]> =>
  fetch("/api/selection", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  }).then((r) => json<number[]>(r));

export const removeSelection = (id: number): Promise<number[]> =>
  fetch(`/api/selection/${id}`, { method: "DELETE" }).then((r) => json<number[]>(r));

export const replaceSelection = (ids: number[]): Promise<number[]> =>
  fetch("/api/selection", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  }).then((r) => json<number[]>(r));

/** Writes the list to the Downloads folder and resolves with the saved file path. */
export const exportList = (body: string): Promise<string> =>
  fetch("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  })
    .then((r) => json<{ file: string }>(r))
    .then((r) => r.file);

/** Subscribes to selection changes pushed by the server (keeps overlay and dock in sync). */
export function onSelectionEvents(handler: (ids: number[]) => void): void {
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
