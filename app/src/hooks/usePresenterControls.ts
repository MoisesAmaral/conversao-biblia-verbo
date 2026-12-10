import { useState } from "react";
import { useApp } from "../context/AppContext";
import { presentationBus } from "../lib/presentationBus";
import type { ProgramMode, ProjectionTheme } from "../components/projection";

/**
 * Estado e ações comuns do painel de projeção (tema, fonte, tela preta/logo,
 * abrir/fechar a Tela 2). Começa com os padrões do perfil da igreja.
 */
export function usePresenterControls() {
  const { profile, plan, presentationActive, openPresentation, closePresentation, toggleFullscreen } = useApp();
  const initialTheme = (profile?.default_theme as ProjectionTheme) ?? "dark";
  const [theme, setTheme] = useState<ProjectionTheme>(plan.themes.includes(initialTheme) ? initialTheme : "dark");
  const [fontSize, setFontSize] = useState(profile?.default_font_size ?? 72);
  const [programMode, setProgramMode] = useState<ProgramMode>("content");
  const send = presentationBus.sendCommand.bind(presentationBus);

  return {
    programMode,
    setProgramMode,
    panelProps: {
      presentationActive,
      programMode,
      theme,
      fontSize,
      onOpenPresentation: () => (presentationActive ? closePresentation() : openPresentation()),
      onToggleFullscreen: toggleFullscreen,
      onClear: () => (send({ type: "clear" }), setProgramMode("logo")),
      onBlack: () => (send({ type: "black" }), setProgramMode("black")),
      onThemeChange: (t: ProjectionTheme) => (setTheme(t), send({ type: "theme", value: t })),
      onFontSizeChange: (s: number) => (setFontSize(s), send({ type: "fontSize", value: s })),
    },
  };
}
