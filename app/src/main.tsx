import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";
import { isDesktop } from "./lib/desktop";

// App Windows: a Tela 2 (/presentation) ocupa a tela inteira, sem barra de título.
if (isDesktop && window.location.pathname !== "/presentation") document.documentElement.classList.add("is-desktop");

ReactDOM.createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
