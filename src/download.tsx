import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { MotionConfig } from "framer-motion";
import DownloadPage from "./components/DownloadPage";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <DownloadPage />
    </MotionConfig>
    <Analytics />
  </StrictMode>,
);
