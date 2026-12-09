import { fallbackImage, Item, itemKey, Pokemon, prettyName, SeparatorItem } from "./api.js";
import { computeFit } from "./layout.js";

const GAP = 6;
const SEPARATOR_HEIGHT = 18;
/** Pointer travel, in pixels, before a press becomes a drag instead of a click. */
const DRAG_THRESHOLD = 5;

export interface BoardActions {
  remove(key: string): void;
  /** Moves an item in front of `beforeKey`, or to the end when it is null. */
  move(key: string, beforeKey: string | null): void;
  edit(separator: SeparatorItem): void;
}

interface Drop {
  beforeKey: string | null;
  /** Element that shows the insertion line, and on which of its sides. */
  mark: Element | null;
  side: string;
}

export class Board {
  private items: Item[] = [];
  private armed: string | null = null;
  private press: { el: HTMLElement; key: string; x: number; y: number; dragging: boolean } | null = null;
  private shown = "";

  constructor(
    private readonly el: HTMLElement,
    private readonly byId: Map<number, Pokemon>,
    private readonly actions: BoardActions,
  ) {
    new ResizeObserver(() => this.layout()).observe(el);
    // Click anywhere outside a tile or separator hides the X.
    document.addEventListener("click", (e) => {
      if (!(e.target as HTMLElement).closest(".item")) this.arm(null);
    });
    // Pointer events rather than HTML5 drag and drop, which the Streamlabs Interact window lacks.
    window.addEventListener("pointermove", (e) => this.onPointerMove(e));
    window.addEventListener("pointerup", (e) => this.onPointerUp(e));
    window.addEventListener("pointercancel", () => this.endDrag());
  }

  set(items: Item[]): void {
    // The server echoes every save: skip it so images do not flicker and drags are not cut off.
    const next = JSON.stringify(items);
    if (next === this.shown) return;
    this.shown = next;
    this.items = items;
    this.press = null;
    if (!items.some((i) => itemKey(i) === this.armed)) this.armed = null;
    this.render();
  }

  private arm(key: string | null): void {
    this.armed = key;
    this.el.querySelectorAll<HTMLElement>(".item").forEach((t) =>
      t.classList.toggle("selected", t.dataset.key === key),
    );
  }

  private render(): void {
    const blocks: HTMLElement[] = [];
    let group: HTMLElement | null = null;
    for (const item of this.items) {
      if (item.type === "separator") {
        blocks.push(this.separator(item));
        group = null;
        continue;
      }
      if (!group) {
        group = document.createElement("div");
        group.className = "group";
        blocks.push(group);
      }
      group.append(this.tile(item, this.byId.get(item.id)!));
    }
    this.el.replaceChildren(...blocks);
    this.arm(this.armed);
    this.layout();
  }

  private tile(item: Item, p: Pokemon): HTMLElement {
    const tile = this.item(item, "tile", prettyName(p.name));
    tile.title = prettyName(p.name);

    const img = document.createElement("img");
    img.src = p.image;
    img.alt = prettyName(p.name);
    img.draggable = false;
    img.addEventListener("error", () => {
      const fb = fallbackImage(p.id);
      if (img.src !== fb) img.src = fb;
    }, { once: true });

    tile.prepend(img);
    return tile;
  }

  private separator(item: SeparatorItem): HTMLElement {
    const bar = this.item(item, "separator", `separator ${item.label}`);
    bar.title = "Double-click to edit";
    bar.style.setProperty("--color", item.color);
    bar.style.setProperty("--ink", ink(item.color));
    bar.addEventListener("dblclick", () => this.actions.edit(item));

    if (item.label) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = item.label;
      bar.prepend(tag);
    }
    return bar;
  }

  /** Shared behaviour of tiles and separators: draggable, click to reveal the X. */
  private item(item: Item, className: string, name: string): HTMLElement {
    const key = itemKey(item);
    const el = document.createElement("div");
    el.className = `item ${className}`;
    el.dataset.key = key;

    const x = document.createElement("button");
    x.className = "remove";
    x.type = "button";
    x.textContent = "×";
    x.setAttribute("aria-label", `Remove ${name}`);
    x.addEventListener("click", (e) => {
      e.stopPropagation();
      this.actions.remove(key);
    });
    // A double-click on the X must not also open the separator editor.
    x.addEventListener("dblclick", (e) => e.stopPropagation());

    el.addEventListener("click", () => this.arm(this.armed === key ? null : key));
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || x.contains(e.target as Node)) return;
      this.press = { el, key, x: e.clientX, y: e.clientY, dragging: false };
    });
    el.append(x);
    return el;
  }

  private onPointerMove(e: PointerEvent): void {
    const press = this.press;
    if (!press) return;
    if (!press.dragging) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < DRAG_THRESHOLD) return;
      press.dragging = true;
      this.arm(null);
      press.el.classList.add("dragging");
    }
    this.showDrop(this.dropAt(e.clientX, e.clientY));
  }

  private onPointerUp(e: PointerEvent): void {
    const press = this.press;
    if (!press?.dragging) {
      this.press = null;
      return;
    }
    const drop = this.dropAt(e.clientX, e.clientY);
    this.endDrag();
    // The release also produces a click, which must not reveal the X.
    const swallow = (click: Event): void => click.stopPropagation();
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true));
    if (drop && drop.beforeKey !== press.key) this.actions.move(press.key, drop.beforeKey);
  }

  /** Works out where the dragged item would land, or null when the pointer is off the board. */
  private dropAt(x: number, y: number): Drop | null {
    const target = document.elementFromPoint(x, y);
    if (!target || !this.el.contains(target)) return null;
    const all = [...this.el.querySelectorAll<HTMLElement>(".item")];
    const before = (index: number): string | null => all[index]?.dataset.key ?? null;

    const item = target.closest<HTMLElement>(".item");
    if (item) {
      const box = item.getBoundingClientRect();
      const horizontal = item.classList.contains("tile");
      const after = horizontal ? x > box.left + box.width / 2 : y > box.top + box.height / 2;
      const side = horizontal ? (after ? "right" : "left") : after ? "bottom" : "top";
      return { beforeKey: before(all.indexOf(item) + (after ? 1 : 0)), mark: item, side };
    }

    // Empty space beside the tiles of a group: add to the end of that group.
    const group = target.closest(".group");
    if (group) {
      const last = group.lastElementChild as HTMLElement;
      return { beforeKey: before(all.indexOf(last) + 1), mark: last, side: "right" };
    }

    // Above the first block goes to the start, anywhere else on the board to the end.
    const first = this.el.firstElementChild;
    if (first && y < first.getBoundingClientRect().top) {
      return { beforeKey: before(0), mark: all[0] ?? null, side: "top" };
    }
    return { beforeKey: null, mark: all[all.length - 1] ?? null, side: "bottom" };
  }

  private showDrop(drop: Drop | null): void {
    this.el.querySelectorAll<HTMLElement>("[data-drop]").forEach((m) => delete m.dataset.drop);
    if (drop?.mark) (drop.mark as HTMLElement).dataset.drop = drop.side;
  }

  private endDrag(): void {
    this.press?.el.classList.remove("dragging");
    this.press = null;
    this.showDrop(null);
  }

  private layout(): void {
    const groups: number[] = [0];
    for (const item of this.items) {
      if (item.type === "separator") groups.push(0);
      else groups[groups.length - 1]!++;
    }
    const { cols, size } = computeFit(
      groups, groups.length - 1, this.el.clientWidth, this.el.clientHeight, GAP, SEPARATOR_HEIGHT,
    );
    this.el.style.setProperty("--cols", String(cols));
    this.el.style.setProperty("--tile", `${size}px`);
  }
}

/** Black or white text, whichever reads better on the colour. */
function ink(color: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
  return r * 299 + g * 587 + b * 114 > 140_000 ? "#000" : "#fff";
}
