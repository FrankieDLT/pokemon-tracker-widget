import { Pokemon, prettyName } from "./api.js";

const MAX_RESULTS = 8;

export class Search {
  private matches: Pokemon[] = [];
  private active = 0;

  constructor(
    private readonly input: HTMLInputElement,
    private readonly list: HTMLUListElement,
    private readonly all: Pokemon[],
    private readonly isSelected: (id: number) => boolean,
    private readonly onPick: (p: Pokemon) => void,
  ) {
    input.addEventListener("input", () => this.update());
    input.addEventListener("focus", () => this.update());
    input.addEventListener("keydown", (e) => this.onKey(e));
    document.addEventListener("click", (e) => {
      if (!(e.target as HTMLElement).closest("#search-wrap")) this.close();
    });
  }

  private update(): void {
    const q = this.input.value.trim().toLowerCase().replace(/\s+/g, "-");
    if (!q) return this.close();
    const exact: Pokemon[] = [];
    const starts: Pokemon[] = [];
    const contains: Pokemon[] = [];
    for (const p of this.all) {
      if (p.name === q) exact.push(p);
      else if (p.name.startsWith(q)) starts.push(p);
      else if (p.name.includes(q)) contains.push(p);
    }
    this.matches = [...exact, ...starts, ...contains].slice(0, MAX_RESULTS);
    this.active = 0;
    this.renderList();
  }

  private renderList(): void {
    if (this.matches.length === 0) return this.close();
    this.list.replaceChildren(
      ...this.matches.map((p, i) => {
        const li = document.createElement("li");
        if (i === this.active) li.classList.add("active");
        if (this.isSelected(p.id)) li.classList.add("added");
        const img = document.createElement("img");
        img.src = p.image;
        img.alt = "";
        img.loading = "lazy";
        const span = document.createElement("span");
        span.textContent = prettyName(p.name);
        li.append(img, span);
        li.addEventListener("mousedown", (e) => {
          e.preventDefault();
          this.pick(p);
        });
        return li;
      }),
    );
    this.list.hidden = false;
  }

  private onKey(e: KeyboardEvent): void {
    if (this.list.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = this.matches.length;
      this.active = (this.active + (e.key === "ArrowDown" ? 1 : n - 1)) % n;
      this.renderList();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const p = this.matches[this.active];
      if (p) this.pick(p);
    } else if (e.key === "Escape") {
      this.close();
    }
  }

  private pick(p: Pokemon): void {
    this.onPick(p);
    this.input.value = "";
    this.close();
    this.input.focus();
  }

  private close(): void {
    this.list.hidden = true;
    this.list.replaceChildren();
    this.matches = [];
  }
}
