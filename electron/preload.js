const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("mqttApi", {
  showContextMenu: (payload) => ipcRenderer.send("show-context-menu", payload),
  getInitialState: () => ipcRenderer.invoke("app:get-initial-state"),
  updateConfig: (payload) => ipcRenderer.invoke("config:update", payload),
  connect: (payload) => ipcRenderer.invoke("mqtt:connect", payload),
  disconnect: () => ipcRenderer.invoke("mqtt:disconnect"),
  startServer: (payload) => ipcRenderer.invoke("mqtt:start-server", payload),
  stopServer: () => ipcRenderer.invoke("mqtt:stop-server"),
  addSubscription: (topic) => ipcRenderer.invoke("mqtt:add-subscription", topic),
  removeSubscription: (topic) => ipcRenderer.invoke("mqtt:remove-subscription", topic),
  publish: (payload) => ipcRenderer.invoke("mqtt:publish", payload),
  connectTcpClient: (payload) => ipcRenderer.invoke("tcp:connect-client", payload),
  disconnectTcpClient: () => ipcRenderer.invoke("tcp:disconnect-client"),
  sendTcpClient: (payload) => ipcRenderer.invoke("tcp:send-client", payload),
  startTcpServer: (payload) => ipcRenderer.invoke("tcp:start-server", payload),
  stopTcpServer: () => ipcRenderer.invoke("tcp:stop-server"),
  sendTcpServer: (payload) => ipcRenderer.invoke("tcp:send-server", payload),
  openUdpClient: (payload) => ipcRenderer.invoke("udp:open-client", payload),
  closeUdpClient: () => ipcRenderer.invoke("udp:close-client"),
  sendUdpClient: (payload) => ipcRenderer.invoke("udp:send-client", payload),
  sendBroadcast: (payload) => ipcRenderer.invoke("udp:send-broadcast", payload),
  startBroadcastListener: (payload) => ipcRenderer.invoke("udp:start-broadcast-listener", payload),
  stopBroadcastListener: () => ipcRenderer.invoke("udp:stop-broadcast-listener"),
  sendHttpRequest: (payload) => ipcRenderer.invoke("http:send-request", payload),
  saveHttpHistory: (history) => ipcRenderer.invoke("http:save-history", history),
  startUdpServer: (payload) => ipcRenderer.invoke("udp:start-server", payload),
  stopUdpServer: () => ipcRenderer.invoke("udp:stop-server"),
  sendUdpServer: (payload) => ipcRenderer.invoke("udp:send-server", payload),
  pingNetworkTargets: (payload) => ipcRenderer.invoke("network:ping", payload),
  connectWebSocket: (payload) => ipcRenderer.invoke("websocket:connect", payload),
  disconnectWebSocket: () => ipcRenderer.invoke("websocket:disconnect"),
  sendWebSocket: (payload) => ipcRenderer.invoke("websocket:send", payload),
  startWebSocketServer: (payload) => ipcRenderer.invoke("websocket:start-server", payload),
  stopWebSocketServer: () => ipcRenderer.invoke("websocket:stop-server"),
  sendWebSocketServer: (payload) => ipcRenderer.invoke("websocket:send-server", payload),
  startLanScan: (payload) => ipcRenderer.invoke("lan-scan:start", payload),
  loadLanScanHistory: () => ipcRenderer.invoke("lan-scan:load-history"),
  stopLanScan: () => ipcRenderer.invoke("lan-scan:stop"),
  pingLanHost: (ip) => ipcRenderer.invoke("lan-scan:ping", ip),
  checkPortOpen: (ip, port, protocol) => ipcRenderer.invoke("lan-scan:check-port", ip, port, protocol),
  saveFavorites: (favorites) => ipcRenderer.invoke("favorites:save", favorites),
  notifyRendererReady: () => ipcRenderer.send("app:renderer-ready"),
  onTrayThemeColor: (handler) => {
    const listener = () => handler();
    ipcRenderer.on("tray:theme-color", listener);
    return () => ipcRenderer.removeListener("tray:theme-color", listener);
  },
  onTrayAbout: (handler) => {
    const listener = () => handler();
    ipcRenderer.on("tray:about", listener);
    return () => ipcRenderer.removeListener("tray:about", listener);
  },
  onLanScanProgress: (handler) => {
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on("lan-scan:progress", listener);
    return () => ipcRenderer.removeListener("lan-scan:progress", listener);
  },
  onLanScanDone: (handler) => {
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on("lan-scan:done", listener);
    return () => ipcRenderer.removeListener("lan-scan:done", listener);
  },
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
  getNetworkConnections: () => ipcRenderer.invoke("network:get-connections"),
  locateNetworkProcessFile: (payload) => ipcRenderer.invoke("network:locate-process-file", payload),
});
