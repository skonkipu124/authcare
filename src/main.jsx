import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AuthCareApp from "./App.jsx";
import "@fontsource-variable/inter";
import "@fontsource/barlow-semi-condensed/latin-800.css";
import "./index.css";

createRoot(document.getElementById("root")).render(<StrictMode><AuthCareApp /></StrictMode>);
