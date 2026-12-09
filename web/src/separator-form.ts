import { DEFAULT_COLOR, SeparatorItem } from "./api.js";

/** Small popup to name and colour a separator, used both to add and to edit one. */
export class SeparatorForm {
  private readonly name: HTMLInputElement;
  private readonly color: HTMLInputElement;
  private onSave: ((label: string, color: string) => void) | null = null;

  constructor(private readonly form: HTMLFormElement) {
    this.name = form.querySelector<HTMLInputElement>('input[name="label"]')!;
    this.color = form.querySelector<HTMLInputElement>('input[name="color"]')!;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.onSave?.(this.name.value, this.color.value);
      this.close();
    });
    form.querySelector('[data-action="cancel"]')!.addEventListener("click", () => this.close());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.close();
    });
  }

  open(current: SeparatorItem | null, onSave: (label: string, color: string) => void): void {
    this.onSave = onSave;
    this.name.value = current?.label ?? "";
    this.color.value = current?.color ?? DEFAULT_COLOR;
    this.form.hidden = false;
    this.name.focus();
  }

  private close(): void {
    this.form.hidden = true;
    this.onSave = null;
  }
}
