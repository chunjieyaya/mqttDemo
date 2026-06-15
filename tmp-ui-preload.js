const { contextBridge } = require("electron");

const initialState = {
  config: {
    server: "localhost",
    port: 1883,
    serverListenPort: 1883,
    serverUsername: "",
    serverPassword: "",
    username: "",
    password: "",
    clientId: "mqtt_demo_preview",
    subscriptions: ["test/topic", "device/status"],
  },
  isConnected: false,
  isServerRunning: false,
  serverClientCount: 0,
  serverClients: [],
  publishHistory: [],
  favorites: [],
  lanScan: {
    ipRange: "",
    devices: [],
    scannedAt: "",
  },
  localIp: "192.168.1.23",
  configPath: "D:\\Pg\\temp\\mqttDemo\\mqttconfig.json",
};

contextBridge.exposeInMainWorld("mqttApi", {
  getInitialState: async () => initialState,
  updateConfig: async () => initialState,
  connect: async () => initialState,
  disconnect: async () => initialState,
  startServer: async () => initialState,
  stopServer: async () => initialState,
  addSubscription: async () => initialState,
  removeSubscription: async () => initialState,
  publish: async () => undefined,
  startLanScan: async () => undefined,
  checkPortOpen: async () => false,
  saveFavorites: async () => initialState,
  notifyRendererReady: () => undefined,
  onLanScanProgress: () => () => undefined,
  onLanScanDone: () => () => undefined,
  onStateChange: () => () => undefined,
  onLog: () => () => undefined,
});
