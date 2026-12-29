const { contextBridge } = require("electron");

// Keep the renderer API narrow. Add IPC methods explicitly as features are implemented.
contextBridge.exposeInMainWorld("lifeosDesktop", {
  platform: "desktop"
});
