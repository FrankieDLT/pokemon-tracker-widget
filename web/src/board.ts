import { fallbackImage, Pokemon, prettyName } from "./api.js";
import { computeFit } from "./layout.js";

const GAP = 6;

export class Board {
  private ids: number[] = [];
  private armed: number | null = null;

  constructor(
    private readonly el: HTMLElement,
    private readonly byId: Map<number, Pokemon>,
    private readonly onRemove: (id: number) => void,
  ) {
    new ResizeObserver(() => this.layout()).observe(el);
    // Click anywhere outside a tile hides the X.
    document.addEventListener("click", (e) => {
      if (!(e.target as HTMLElement).closest(".tile")) this.arm(null);
    });
  }

  set(ids: number[]): void {
    this.ids = ids.filter((id) => this.byId.has(id));
    if (this.armed !== null && !this.ids.includes(this.armed)) this.armed = null;
    this.render();
  }

  private arm(id: number | null): void {
    this.armed = id;
    this.el.querySelectorAll<HTMLElement>(".tile").forEach((t) =>
      t.classList.toggle("selected", Number(t.dataset.id) === id),
    );
  }

  private render(): void {
    this.el.replaceChildren(...this.ids.map((id) => this.tile(this.byId.get(id)!)));
    this.arm(this.armed);
    this.layout();
  }

  private tile(p: Pokemon): HTMLElement {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.dataset.id = String(p.id);
    tile.title = prettyName(p.name);

    const img = document.createElement("img");
    img.src = p.image;
    img.alt = prettyName(p.name);
    img.draggable = false;
    img.addEventListener("error", () => {
      const fb = fallbackImage(p.id);
      if (img.src !== fb) img.src = fb;
    }, { once: true });

    const x = document.createElement("button");
    x.className = "remove";
    x.type = "button";
    x.textContent = "×";
    x.setAttribute("aria-label", `Remove ${prettyName(p.name)}`);
    x.addEventListener("click", (e) => {
      e.stopPropagation();
      this.onRemove(p.id);
    });

    tile.addEventListener("click", () => this.arm(this.armed === p.id ? null : p.id));
    tile.append(img, x);
    return tile;
  }

  private layout(): void {
    const { cols, size } = computeFit(this.ids.length, this.el.clientWidth, this.el.clientHeight, GAP);
    this.el.style.setProperty("--cols", String(cols));
    this.el.style.setProperty("--tile", `${size}px`);
  }
}
