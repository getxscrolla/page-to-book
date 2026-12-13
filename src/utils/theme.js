// Light is the default: this is a page about paper books. Whether we start
// dark instead is decided once, before first paint, by the inline script in
// public/index.html reading the same localStorage key. This store only mirrors
// that <html> class so any component can read or toggle it.
import { store } from "olum";

const STORAGE_KEY = "page-to-book-theme";

export const theme = store({
  isDark: document.documentElement.classList.contains("dark"),
  toggle() {
    this.isDark = !this.isDark;
    document.documentElement.classList.toggle("dark", this.isDark);
    try {
      localStorage.setItem(STORAGE_KEY, this.isDark ? "dark" : "light");
    } catch (e) {
      // private mode or a full quota: the choice just does not outlive the tab
    }
  },
});
