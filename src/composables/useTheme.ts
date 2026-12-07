import { ref } from 'vue';

/* Operator-switched theme (PRODUCT.md: "not purely OS-preference-driven" — the same
 * person moves between a bright office and a dim dock in one shift, so this is an
 * explicit toggle persisted per-device, not derived from prefers-color-scheme).
 * Module-level singleton so every screen (via the shared AppMenu) reads/writes the
 * same state instead of each page re-deriving it. */
const THEME_KEY = 'topo_theme';
const isDark = ref(localStorage.getItem(THEME_KEY) === 'dark');

function applyTheme(): void {
  if (isDark.value) {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}
applyTheme();

export function useTheme() {
  function toggleTheme(): void {
    isDark.value = !isDark.value;
    localStorage.setItem(THEME_KEY, isDark.value ? 'dark' : 'light');
    applyTheme();
  }

  return { isDark, toggleTheme };
}
