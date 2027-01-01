// Three surfaces to read on: the printed page, the same page in lamplight, and
// the lamp off. Light is the default -- this is a reading surface and the
// design is a sheet of paper. The inline script in public/index.html sets the
// class before first paint from the same key, so a reader who chose dark never
// gets a white flash at 1am; this store only mirrors whatever that script set,
// so any component can read or change it.
import { store } from "olum";

const STORAGE_KEY = "page-to-book-theme";

// Ordered as the buttons read: the page getting darker, left to right. "light"
// carries no class of its own -- it is what :root already says.
export const MODES = [
  { id: "light", label: "فاتح" },
  { id: "warm", label: "دافئ" },
  { id: "dark", label: "داكن" },
];

const root = () => document.documentElement;
const current = () => (root().classList.contains("dark") ? "dark" : root().classList.contains("warm") ? "warm" : "light");

export const theme = store({
  mode: current(),
  modes() {
    return MODES;
  },
  set(mode) {
    if (!MODES.some((m) => m.id === mode)) return;
    this.mode = mode;
    root().classList.toggle("dark", mode === "dark");
    root().classList.toggle("warm", mode === "warm");
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (e) {
      // private mode or a full quota -- the choice just does not outlive the tab
    }
  },
});
