import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "@fontsource/poppins/900.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { GateScreen } from "./gate/GateScreen";
import "./styles/global.css";

declare const __VIVIDLIFE_SEALED__: boolean;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {__VIVIDLIFE_SEALED__ ? <App /> : (
      <GateScreen>
        <App />
      </GateScreen>
    )}
  </StrictMode>,
);
