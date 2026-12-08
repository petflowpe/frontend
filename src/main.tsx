
  import { createRoot } from "react-dom/client";
  import App from "./App.tsx";
  import "./i18n";
  import "./index.css";
  import "./styles/globals.css";
  import "./styles/vetflow-theme.css";
  import "./styles/public-portal.css";

  createRoot(document.getElementById("root")!).render(<App />);
  