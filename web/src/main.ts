import {
  exportList,
  getItems,
  getPokemon,
  Item,
  itemKey,
  newSeparator,
  normalizeItems,
  onItemsEvents,
  Pokemon,
  saveItems,
  SeparatorItem,
} from "./api.js";
import { Board } from "./board.js";
import { Menu } from "./menu.js";
import { Search } from "./search.js";
import { SeparatorForm } from "./separator-form.js";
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
  let items: Item[] = [];
  const form = new SeparatorForm(document.getElementById("separator-form") as HTMLFormElement);

  const apply = (next: Item[]): void => {
    items = next;
    board.set(next);
  };
  const load = (raw: unknown): void => apply(normalizeItems(raw, byId));

  // Saves run one after another so an older list can never overwrite a newer one.
  let saving: Promise<unknown> = Promise.resolve();
  const commit = (next: Item[]): Promise<unknown> => {
    apply(next);
    const save = saving.then(() => saveItems(next));
    saving = save.catch(async (e) => {
      console.error(e);
      toast("Could not save");
      await getItems().then(load).catch(console.error);
    });
    return save;
  };
  const change = (next: Item[]): void => void commit(next).catch(() => {});

  const editSeparator = (current: SeparatorItem): void => {
    form.open(current, (label, color) => {
      const updated = newSeparator(label, color, current.key);
      change(items.map((i) => (itemKey(i) === itemKey(current) ? updated : i)));
    });
  };

  const board = new Board(boardEl, byId, {
    remove: (key) => change(items.filter((i) => itemKey(i) !== key)),
    move: (key, beforeKey) => {
      const moved = items.find((i) => itemKey(i) === key);
      if (!moved) return;
      const next = items.filter((i) => i !== moved);
      const at = next.findIndex((i) => itemKey(i) === beforeKey);
      next.splice(at < 0 ? next.length : at, 0, moved);
      change(next);
    },
    edit: editSeparator,
  });

  const isSelected = (id: number): boolean => items.some((i) => i.type === "pokemon" && i.id === id);

  // New Pokémon go to the end of the list, which is below the latest separator.
  new Search(input, results, all, isSelected, (p) => {
    if (!isSelected(p.id)) change([...items, { type: "pokemon", id: p.id }]);
  });

  input.disabled = false;
  input.placeholder = "Search Pokémon…";

  load(await getItems());
  onItemsEvents(load);

  const exportCurrent = async (): Promise<void> => {
    try {
      toast(`Saved to ${await exportList(buildExport(items, byId))}`);
    } catch (e) {
      console.error(e);
      toast("Export failed");
    }
  };

  const importFile = async (file: File): Promise<void> => {
    try {
      const { items: imported, unknown } = parseImport(await file.text(), all);
      const separators = imported.filter((i) => i.type === "separator").length;
      const pokemon = imported.length - separators;
      // A file with nothing recognisable is probably the wrong file: keep the current list.
      if (pokemon === 0 && unknown > 0) throw new Error("No known Pokémon in file");
      await commit(imported);
      toast(
        `Imported ${pokemon} Pokémon, ${separators} separators` + (unknown ? ` (${unknown} not found)` : ""),
      );
    } catch (e) {
      console.error(e);
      toast("Import failed: list unchanged");
    }
  };

  new Menu(
    document.getElementById("menu-btn") as HTMLButtonElement,
    document.getElementById("menu") as HTMLElement,
    () => form.open(null, (label, color) => change([...items, newSeparator(label, color)])),
    () => void exportCurrent(),
    (file) => void importFile(file),
  );
}

void start();
