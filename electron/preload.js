const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("mqttApi", {
  getInitialState: () => ipcRenderer.invoke("app:get-initial-state"),
  updateConfig: (payload) => ipcRenderer.invoke("config:update", payload),
  connect: (payload) => ipcRenderer.invoke("mqtt:connect", payload),
  disconnect: () => ipcRenderer.invoke("mqtt:disconnect"),
  startServer: (payload) => ipcRenderer.invoke("mqtt:start-server", payload),
  stopServer: () => ipcRenderer.invoke("mqtt:stop-server"),
  addSubscription: (topic) => ipcRenderer.invoke("mqtt:add-subscription", topic),
  removeSubscription: (topic) => ipcRenderer.invoke("mqtt:remove-subscription", topic),
  publish: (payload) => ipcRenderer.invoke("mqtt:publish", payload),
  notifyRendererReady: () => ipcRenderer.send("app:renderer-ready"),
  onStateChange: (handler) => {
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on("mqtt:state", listener);
    return () => ipcRenderer.removeListener("mqtt:state", listener);
  },
  onLog: (handler) => {
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on("mqtt:log", listener);
    return () => ipcRenderer.removeListener("mqtt:log", listener);
  },
});
