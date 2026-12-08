import { createRoot } from "react-dom/client";
import { OynProvider } from "@oyn/react";
import { SurfaceLab } from "./surface-lab";
import { LegacyLab } from "./legacy-lab";
import "./globals.css";

const legacy = location.pathname.replace(/\/$/, "") === "/legacy";
document.title = legacy ? "Legacy Lab · oyn" : "Surface Lab · oyn";
createRoot(document.getElementById("root")!).render(
  <OynProvider>{legacy ? <LegacyLab /> : <SurfaceLab />}</OynProvider>,
);
