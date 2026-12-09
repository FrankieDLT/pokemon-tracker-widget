let timer = 0;

/** Shows a short message at the bottom of the widget. */
export function toast(message: string): void {
  const el = document.getElementById("toast") as HTMLElement;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (el.hidden = true), 4000);
}
