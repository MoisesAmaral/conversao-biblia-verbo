import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { MotionConfig } from "framer-motion";
import AfiliadosPage from "./components/AfiliadosPage";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <AfiliadosPage />
    </MotionConfig>
    <Analytics />
  </StrictMode>,
);
