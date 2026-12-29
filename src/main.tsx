import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app/App";
import "../components/styles/global.css";
import "./core/styles/global.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
