import {
  addSelection,
  exportList,
  getPokemon,
  getSelection,
  onSelectionEvents,
  Pokemon,
  removeSelection,
  replaceSelection,
} from "./api.js";
import { Board } from "./board.js";
import { Menu } from "./menu.js";
import { Search } from "./search.js";
import { toast } from "./toast.js";
import { buildExport, parseImport } from "./transfer.js";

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

  const exportCurrent = async (): Promise<void> => {
    try {
      toast(`Saved to ${await exportList(buildExport(selected, byId))}`);
    } catch (e) {
      console.error(e);
      toast("Export failed");
    }
  };

  const importFile = async (file: File): Promise<void> => {
    try {
      const { ids, unknown } = parseImport(await file.text(), all);
      // A file with nothing recognisable is probably the wrong file: keep the current list.
      if (ids.length === 0 && unknown > 0) throw new Error("No known Pokémon in file");
      apply(await replaceSelection(ids));
      toast(`Imported ${ids.length}` + (unknown ? ` (${unknown} not found)` : ""));
    } catch (e) {
      console.error(e);
      toast("Import failed: list unchanged");
    }
  };

  new Menu(
    document.getElementById("menu-btn") as HTMLButtonElement,
    document.getElementById("menu") as HTMLElement,
    () => void exportCurrent(),
    (file) => void importFile(file),
  );
}

void start();
