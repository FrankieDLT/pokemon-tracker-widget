/** Dropdown with the Add separator, Import and Export actions. */
export class Menu {
  private readonly picker: HTMLInputElement;

  constructor(
    private readonly button: HTMLButtonElement,
    private readonly panel: HTMLElement,
    onAddSeparator: () => void,
    onExport: () => void,
    onImport: (file: File) => void,
  ) {
    this.picker = panel.querySelector<HTMLInputElement>('input[type="file"]')!;

    button.addEventListener("click", () => this.toggle(panel.hidden));
    panel.addEventListener("click", (e) => {
      const action = (e.target as HTMLElement).dataset.action;
      if (!action) return;
      this.toggle(false);
      if (action === "separator") onAddSeparator();
      else if (action === "export") onExport();
      else this.picker.click();
    });
    this.picker.addEventListener("change", () => {
      const file = this.picker.files?.[0];
      // Reset so that picking the same file again still fires "change".
      this.picker.value = "";
      if (file) onImport(file);
    });
    document.addEventListener("click", (e) => {
      const target = e.target as Node;
      if (!button.contains(target) && !panel.contains(target)) this.toggle(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.toggle(false);
    });
  }

  private toggle(open: boolean): void {
    this.panel.hidden = !open;
    this.button.setAttribute("aria-expanded", String(open));
  }
}
