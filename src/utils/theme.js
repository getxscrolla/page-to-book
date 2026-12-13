// Dark is the default. Whether we start in light mode instead is decided once,
// synchronously, by the inline script in public/index.html reading the same
// localStorage key (so there is no flash of the wrong theme). This store only
// mirrors that <html> class so any component can read or toggle it.
import { store } from "olum";

const STORAGE_KEY = "page-to-book-theme";

export const theme = store({
  isLight: document.documentElement.classList.contains("light"),
  toggle() {
    this.isLight = !this.isLight;
    document.documentElement.classList.toggle("light", this.isLight);
    try {
      localStorage.setItem(STORAGE_KEY, this.isLight ? "light" : "dark");
    } catch (e) {
      // private mode or a full quota: the choice just does not outlive the tab
    }
  },
});
