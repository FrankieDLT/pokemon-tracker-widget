import { addSelection, getPokemon, getSelection, onSelectionEvents, Pokemon, removeSelection } from "./api.js";
import { Board } from "./board.js";
import { Search } from "./search.js";

async function start(): Promise<void> {
  if (new URLSearchParams(location.search).get("bg") === "transparent") {
    document.body.classList.add("transparent");
  }

  const input = document.getElementById("search") as HTMLInputElement;
  const results = document.getElementById("results") as HTMLUListElement;
  const boardEl = document.getElementById("board") as HTMLElement;

  input.disabled = true;
  input.placeholder = "Loading Pokémon…";

  let all: Pokemon[];
  try {
    all = await getPokemon();
  } catch {
    input.placeholder = "Could not load Pokémon (retrying…)";
    setTimeout(() => location.reload(), 5000);
    return;
  }
  const byId = new Map(all.map((p) => [p.id, p]));
  let selected: number[] = [];

  const board = new Board(boardEl, byId, (id) => {
    removeSelection(id).then(apply).catch(console.error);
  });

  const apply = (ids: number[]): void => {
    selected = ids;
    board.set(ids);
  };

  new Search(input, results, all, (id) => selected.includes(id), (p) => {
    addSelection(p.id).then(apply).catch(console.error);
  });

  input.disabled = false;
  input.placeholder = "Search Pokémon…";

  apply(await getSelection());
  onSelectionEvents(apply);
}

void start();
