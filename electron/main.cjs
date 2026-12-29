const { app, BrowserWindow } = require("electron");
const path = require("path");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: "LifeOS",
    backgroundColor: "#F5F6F8",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (!app.isPackaged) {
    mainWindow.loadURL("http://127.0.0.1:5173");

    mainWindow.webContents.openDevTools();

    mainWindow.webContents.on("did-fail-load", (event, code, description, url) => {
      console.error("LOAD ERROR:", code, description, url);
    });

    mainWindow.webContents.on("console-message", (event, details) => {
      console.log("RENDERER:", details.message);
    });
  } else {
    mainWindow.loadFile(
      path.join(__dirname, "../../../dist/index.html")
    );
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});