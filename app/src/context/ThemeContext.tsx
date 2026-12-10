import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";

/** O que o usuário escolheu. */
export type ThemeMode = "light" | "dark" | "system";
/** O tema efetivamente aplicado. */
export type Theme = "light" | "dark";

interface ThemeContextType {
  /** Tema aplicado agora (já resolve "system"). */
  theme: Theme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Alterna entre claro e escuro (sai de "system"). */
  toggleTheme: () => void;
}

const STORAGE_KEY = "theme-mode";
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function systemPrefersDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function readMode(): ThemeMode {
  const stored = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("theme");
  return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

function resolve(mode: ThemeMode): Theme {
  return mode === "system" ? (systemPrefersDark() ? "dark" : "light") : mode;
}

// A troca de tema é só a classe .dark no <html>: os tokens em styles/tokens.css
// fazem o resto. O index.html aplica a mesma regra antes da primeira pintura.
function apply(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(readMode);
  const [theme, setTheme] = useState<Theme>(() => resolve(readMode()));

  useEffect(() => {
    const next = resolve(mode);
    setTheme(next);
    apply(next);
    localStorage.setItem(STORAGE_KEY, mode);

    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const t = mq.matches ? "dark" : "light";
      setTheme(t);
      apply(t);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  const setMode = useCallback((m: ThemeMode) => setModeState(m), []);
  const toggleTheme = useCallback(() => setModeState(resolve(readMode()) === "dark" ? "light" : "dark"), []);

  return <ThemeContext.Provider value={{ theme, mode, setMode, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme deve ser usado dentro de um ThemeProvider");
  return ctx;
}
