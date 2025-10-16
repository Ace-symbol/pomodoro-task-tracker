import { app as n, BrowserWindow as t } from "electron";
import { fileURLToPath as c } from "node:url";
import o from "node:path";
const i = o.dirname(c(import.meta.url));
process.env.APP_ROOT = o.join(i, "..");
const s = process.env.VITE_DEV_SERVER_URL, m = o.join(process.env.APP_ROOT, "dist-electron"), r = o.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = s ? o.join(process.env.APP_ROOT, "public") : r;
let e;
function d() {
  e = new t({
    icon: o.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    webPreferences: {
      preload: o.join(i, "preload.mjs")
    }
  }), process.env.NODE_ENV === "development" && e.webContents.openDevTools(), e.on("minimize", () => {
    e == null || e.webContents.send("window-minimized");
  }), e.on("restore", () => {
    e == null || e.webContents.send("window-restored");
  }), e.on("focus", () => {
    e == null || e.webContents.send("window-focused");
  }), e.webContents.on("did-finish-load", () => {
    e == null || e.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  }), s ? e.loadURL(s) : e.loadFile(o.join(r, "index.html"));
}
n.on("window-all-closed", () => {
  process.platform !== "darwin" && (n.quit(), e = null);
});
n.on("activate", () => {
  t.getAllWindows().length === 0 && d();
});
n.whenReady().then(d);
export {
  m as MAIN_DIST,
  r as RENDERER_DIST,
  s as VITE_DEV_SERVER_URL
};
