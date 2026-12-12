import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import StorageDemo from "./StorageDemo";
import "./index.css";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <StorageDemo />
    </StrictMode>
);