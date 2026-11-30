// FreshLien Autopilot desktop shell.
// Opens the workspace and checks for new hot leads every 30 minutes.
const { app, BrowserWindow, Notification } = require("electron");

const APP_URL = process.env.FRESHLIEN_URL || "http://localhost:3000/app";
const CHECK_EVERY_MS = 30 * 60 * 1000;

function createWindow() {
  const win = new BrowserWindow({ width: 1200, height: 800, title: "FreshLien Autopilot" });
  win.loadURL(APP_URL);
}

async function checkHotLeads() {
  try {
    const res = await fetch(new URL("/api/hot-leads", APP_URL));
    if (!res.ok) return;
    const { count } = await res.json();
    if (count > 0) new Notification({ title: "FreshLien Autopilot", body: `${count} new interested replies` }).show();
  } catch {
    // Offline or server down: try again next round.
  }
}

app.whenReady().then(() => {
  createWindow();
  checkHotLeads();
  setInterval(checkHotLeads, CHECK_EVERY_MS);
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
