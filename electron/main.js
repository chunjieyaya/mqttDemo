const { app, BrowserWindow, ipcMain, Menu, Tray } = require("electron");
const path = require("path");
const fs = require("fs");
const fsPromises = require("fs/promises");
const os = require("os");
const net = require("net");
const http = require("http");
const dgram = require("dgram");
const dns = require("dns").promises;
const { execFile } = require("child_process");
const { Aedes } = require("aedes");
const mqtt = require("mqtt");
const WebSocket = require("ws");

const DEFAULT_CONFIG = {
  server: "localhost",
  port: 1883,
  serverListenPort: 1883,
  serverUsername: "",
  serverPassword: "",
  username: "",
  password: "",
  clientId: "",
  tcpClientHost: "localhost",
  tcpClientPort: 9000,
  tcpClientTargetMode: "single",
  tcpClientIpRange: "",
  tcpServerListenPort: 9000,
  udpClientHost: "localhost",
  udpClientPort: 9000,
  udpClientTargetMode: "single",
  udpClientIpRange: "",
  udpClientLocalPort: 0,
  udpServerListenPort: 9000,
  httpServerListenPort: 8080,
  websocketUrl: "ws://localhost:8080",
  websocketServerListenPort: 8081,
  websocketMessageType: 1,
  networkSendType: 1,
  subscriptions: [],
};

const MAX_PUBLISH_HISTORY = 100;
const MAX_LAN_SCAN_HOSTS = 512;
const LAN_SCAN_CONCURRENCY = 48;
const NETWORK_BATCH_SEND_CONCURRENCY = 32;
const TCP_BATCH_CONNECT_TIMEOUT = 1800;
const LAN_SCAN_CACHE_FILE = "lanscanhistory.json";
const MAX_HTTP_BODY_BYTES = 2 * 1024 * 1024;

class MqttService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.broker = null;
    this.brokerServer = null;
    this.brokerSockets = new Set();
    this.serverClients = new Map();
    this.isServerRunning = false;
    this.tcpClient = null;
    this.tcpClientConnected = false;
    this.tcpServer = null;
    this.tcpServerSockets = new Set();
    this.tcpServerClients = new Map();
    this.isTcpServerRunning = false;
    this.udpClient = null;
    this.udpClientReady = false;
    this.udpServer = null;
    this.isUdpServerRunning = false;
    this.httpServer = null;
    this.isHttpServerRunning = false;
    this.webSocketClient = null;
    this.webSocketConnected = false;
    this.webSocketServer = null;
    this.webSocketServerClients = new Map();
    this.isWebSocketServerRunning = false;
    this.config = { ...DEFAULT_CONFIG };
    this.publishHistory = [];
    this.favorites = [];
    this.lanScanState = {
      ipRange: "",
      devices: [],
      scannedAt: "",
    };
    this.mainWindow = null;
    this.isManualDisconnect = false;
    this.activeLanScan = null;
  }

  setMainWindow(mainWindow) {
    this.mainWindow = mainWindow;
  }

  async loadConfig() {
    try {
      const content = await fsPromises.readFile(this.getConfigPath(), "utf8");
      const parsed = JSON.parse(content);
      this.config = {
        ...DEFAULT_CONFIG,
        ...parsed,
        subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      };
    } catch (error) {
      if (error.code !== "ENOENT") {
        this.pushSystemLog(`加载配置失败: ${error.message}`);
      }
      this.config = { ...DEFAULT_CONFIG };
    }
  }

  async saveConfig() {
    const payload = JSON.stringify(this.config, null, 2);
    await fsPromises.writeFile(this.getConfigPath(), payload, "utf8");
  }

  async loadPublishHistory() {
    try {
      const content = await fsPromises.readFile(this.getPublishHistoryPath(), "utf8");
      const parsed = JSON.parse(content);
      const history = Array.isArray(parsed) ? parsed : parsed.history;
      this.publishHistory = this.normalizePublishHistory(history);
    } catch (error) {
      if (error.code !== "ENOENT") {
        this.pushSystemLog(`加载历史发布失败: ${error.message}`);
      }
      this.publishHistory = [];
    }
  }

  async loadLanScanHistory() {
    try {
      const content = await fsPromises.readFile(this.getLanScanHistoryPath(), "utf8");
      const parsed = JSON.parse(content);
      this.lanScanState = {
        ipRange: String(parsed.ipRange || ""),
        scannedAt: String(parsed.scannedAt || ""),
        devices: normalizeLanScanDevices(parsed.devices),
      };
    } catch (error) {
      if (error.code !== "ENOENT") {
        this.pushSystemLog(`加载局域网扫描结果失败: ${error.message}`);
      }
      this.lanScanState = {
        ipRange: "",
        scannedAt: "",
        devices: [],
      };
    }
  }

  async savePublishHistory() {
    const payload = JSON.stringify(this.publishHistory.slice(0, MAX_PUBLISH_HISTORY), null, 2);
    await fsPromises.writeFile(this.getPublishHistoryPath(), payload, "utf8");
  }

  async saveLanScanHistory() {
    const payload = JSON.stringify(this.lanScanState, null, 2);
    await fsPromises.writeFile(this.getLanScanHistoryPath(), payload, "utf8");
  }

  async loadFavorites() {
    try {
      const content = await fsPromises.readFile(this.getFavoritesPath(), "utf8");
      const parsed = JSON.parse(content);
      this.favorites = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (error.code !== "ENOENT") {
        this.pushSystemLog(`加载收藏失败：${error.message}`);
      }
      this.favorites = [];
    }
  }

  async saveFavorites() {
    const payload = JSON.stringify(this.favorites, null, 2);
    await fsPromises.writeFile(this.getFavoritesPath(), payload, "utf8");
  }

  normalizePublishHistory(history) {
    if (!Array.isArray(history)) {
      return [];
    }

    return history
      .filter((item) => item && typeof item === "object")
      .map((item) => ({
        time: item.time || new Date().toISOString(),
        topic: String(item.topic || ""),
        message: String(item.message ?? ""),
        messageType: Number(item.messageType) || 0,
        clientId: String(item.clientId || ""),
        clientIp: String(item.clientIp || ""),
      }))
      .filter((item) => item.topic)
      .slice(0, MAX_PUBLISH_HISTORY);
  }

  async updateConfig(partialConfig) {
    this.config = {
      ...this.config,
      ...partialConfig,
      port: Number(partialConfig.port ?? this.config.port) || 1883,
      serverListenPort: Number(partialConfig.serverListenPort ?? this.config.serverListenPort) || 1883,
      tcpClientPort: Number(partialConfig.tcpClientPort ?? this.config.tcpClientPort) || 9000,
      tcpClientTargetMode: normalizeNetworkTargetMode(partialConfig.tcpClientTargetMode ?? this.config.tcpClientTargetMode),
      tcpClientIpRange: String(partialConfig.tcpClientIpRange ?? this.config.tcpClientIpRange ?? "").trim(),
      tcpServerListenPort: Number(partialConfig.tcpServerListenPort ?? this.config.tcpServerListenPort) || 9000,
      udpClientPort: Number(partialConfig.udpClientPort ?? this.config.udpClientPort) || 9000,
      udpClientTargetMode: normalizeNetworkTargetMode(partialConfig.udpClientTargetMode ?? this.config.udpClientTargetMode),
      udpClientIpRange: String(partialConfig.udpClientIpRange ?? this.config.udpClientIpRange ?? "").trim(),
      udpClientLocalPort: Number(partialConfig.udpClientLocalPort ?? this.config.udpClientLocalPort) || 0,
      udpServerListenPort: Number(partialConfig.udpServerListenPort ?? this.config.udpServerListenPort) || 9000,
      httpServerListenPort: Number(partialConfig.httpServerListenPort ?? this.config.httpServerListenPort) || 8080,
      websocketUrl: String(partialConfig.websocketUrl ?? this.config.websocketUrl ?? "").trim(),
      websocketServerListenPort: Number(partialConfig.websocketServerListenPort ?? this.config.websocketServerListenPort) || 8081,
      websocketMessageType: Number(partialConfig.websocketMessageType ?? this.config.websocketMessageType) || 1,
      networkSendType: Number(partialConfig.networkSendType ?? this.config.networkSendType) || 1,
      clientId: String(partialConfig.clientId ?? this.config.clientId ?? "").trim(),
      subscriptions: Array.isArray(partialConfig.subscriptions)
        ? [...new Set(partialConfig.subscriptions.filter(Boolean))]
        : this.config.subscriptions,
    };
    await this.saveConfig();
    this.emitState();
    return this.getState();
  }

  getConfigPath() {
    // 打包后 __dirname 会指向应用资源目录，不适合作为可写配置目录。
    // portable 包运行时，process.execPath 会落到临时解压目录，需要优先使用启动器注入的原始目录。
    // 其他打包场景再回退到 exe 所在目录；开发环境使用启动命令所在目录。
    const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
    const startupDir = app.isPackaged
      ? (portableDir && portableDir.trim()) || path.dirname(process.execPath)
      : process.cwd();
    return path.join(startupDir, "mqttconfig.json");
  }

  getPublishHistoryPath() {
    return path.join(path.dirname(this.getConfigPath()), "mqttpublishhistory.json");
  }

  getLanScanHistoryPath() {
    return path.join(path.dirname(this.getConfigPath()), LAN_SCAN_CACHE_FILE);
  }

  getFavoritesPath() {
    return path.join(path.dirname(this.getConfigPath()), "mqttfavorites.json");
  }

  getState() {
    return {
      config: {
        ...this.config,
        subscriptions: [...this.config.subscriptions],
      },
      isConnected: this.isConnected,
      isServerRunning: this.isServerRunning,
      serverClientCount: this.serverClients.size,
      serverClients: this.getServerClientSnapshots(),
      tcpClientConnected: this.tcpClientConnected,
      isTcpServerRunning: this.isTcpServerRunning,
      tcpServerClientCount: this.tcpServerClients.size,
      tcpServerClients: this.getTcpServerClientSnapshots(),
      udpClientReady: this.udpClientReady,
      isUdpServerRunning: this.isUdpServerRunning,
      isHttpServerRunning: this.isHttpServerRunning,
      webSocketConnected: this.webSocketConnected,
      isWebSocketServerRunning: this.isWebSocketServerRunning,
      webSocketServerClientCount: this.webSocketServerClients.size,
      webSocketServerClients: this.getWebSocketServerClientSnapshots(),
      publishHistory: [...this.publishHistory],
      favorites: [...this.favorites],
      lanScan: {
        ...this.lanScanState,
        devices: [...this.lanScanState.devices],
      },
      localIp: getLocalIPv4(),
      configPath: this.getConfigPath(),
    };
  }

  getServerClientSnapshots() {
    return [...this.serverClients.values()]
      .map((item) => ({
        ...item,
        durationSeconds: Math.max(0, Math.floor((Date.now() - item.connectedAtMs) / 1000)),
      }))
      .sort((left, right) => left.id.localeCompare(right.id, "zh-CN"));
  }

  getTcpServerClientSnapshots() {
    return [...this.tcpServerClients.values()]
      .map((item) => ({
        ...item,
        durationSeconds: Math.max(0, Math.floor((Date.now() - item.connectedAtMs) / 1000)),
      }))
      .sort((left, right) => left.id.localeCompare(right.id, "zh-CN"));
  }

  getWebSocketServerClientSnapshots() {
    return [...this.webSocketServerClients.values()]
      .map((item) => ({
        ...item,
        durationSeconds: Math.max(0, Math.floor((Date.now() - item.connectedAtMs) / 1000)),
      }))
      .sort((left, right) => left.id.localeCompare(right.id, "zh-CN"));
  }

  createServerClientSnapshot(client) {
    const subscriptions = client?.subscriptions && typeof client.subscriptions === "object"
      ? Object.entries(client.subscriptions).map(([topic, subscription]) => ({
          topic,
          qos: Number(subscription?.qos ?? 0),
        }))
      : [];

    return {
      id: String(client?.id || "unknown"),
      remoteAddress: client?.conn?.remoteAddress || "",
      remotePort: client?.conn?.remotePort || "",
      clean: Boolean(client?.clean),
      protocolVersion: client?.version || "",
      connected: Boolean(client?.connected),
      connectedAt: new Date().toISOString(),
      connectedAtMs: Date.now(),
      subscriptionCount: subscriptions.length,
      subscriptions,
    };
  }

  refreshServerClientSnapshot(client) {
    const clientId = String(client?.id || "");
    if (!clientId || !this.serverClients.has(clientId)) {
      return;
    }

    const previous = this.serverClients.get(clientId);
    this.serverClients.set(clientId, {
      ...this.createServerClientSnapshot(client),
      connectedAt: previous.connectedAt,
      connectedAtMs: previous.connectedAtMs,
    });
    this.emitState();
  }

  emitState() {
    this.sendToRenderer("mqtt:state", this.getState());
  }

  sendToRenderer(channel, payload) {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) {
      return;
    }
    this.mainWindow.webContents.send(channel, payload);
  }

  pushSystemLog(message) {
    this.pushLog({
      topic: "系统",
      message,
      isSent: false,
      clientId: "系统",
      clientIp: "系统",
    });
  }

  pushLog({ topic, message, isSent, messageType = 0, clientId = "", clientIp = "" }) {
    const logItem = {
      time: new Date().toISOString(),
      topic,
      message,
      isSent,
      messageType,
      clientId,
      clientIp,
    };

    this.sendToRenderer("mqtt:log", logItem);
    return logItem;
  }

  async addPublishHistory(item) {
    this.publishHistory = this.normalizePublishHistory([item, ...this.publishHistory]);
    try {
      await this.savePublishHistory();
      this.emitState();
    } catch (error) {
      // MQTT 消息已经发送成功，历史文件保存失败只记日志，避免把发送结果误判为失败。
      this.pushSystemLog(`保存历史发布失败: ${error.message}`);
    }
  }

  async connect(connectionConfig) {
    if (this.isConnected) {
      await this.disconnect();
    }

    const nextConfig = {
      ...this.config,
      ...connectionConfig,
      port: Number(connectionConfig.port) || 1883,
    };

    if (!nextConfig.server || !String(nextConfig.server).trim()) {
      throw new Error("请输入服务器地址");
    }

    this.config = {
      ...nextConfig,
      subscriptions: [...new Set((nextConfig.subscriptions || this.config.subscriptions).filter(Boolean))],
    };
    await this.saveConfig();

    const clientId = String(this.config.clientId || "").trim() || `TestMqtt_${Date.now()}`;
    const options = {
      host: this.config.server,
      port: this.config.port,
      protocol: "mqtt",
      clientId,
      username: this.config.username || undefined,
      password: this.config.password || undefined,
      reconnectPeriod: 0,
      connectTimeout: 5000,
      clean: true,
    };

    this.pushSystemLog(`正在连接到 ${this.config.server}:${this.config.port}...`);

    await new Promise((resolve, reject) => {
      let connecting = true;
      const client = mqtt.connect(options);
      this.client = client;
      this.isManualDisconnect = false;

      const handleError = (error) => {
        if (!connecting) {
          this.pushSystemLog(`连接异常: ${error.message}`);
          return;
        }

        connecting = false;
        try {
          client.end(true);
        } catch {
          // 这里不再抛异常，避免二次报错覆盖原始错误。
        }
        this.client = null;
        this.isConnected = false;
        this.emitState();
        reject(error);
      };

      client.once("connect", async () => {
        connecting = false;
        this.isConnected = true;
        this.pushSystemLog("已连接到 MQTT 服务器");
        this.emitState();

        try {
          await this.subscribeAll();
          resolve();
        } catch (error) {
          reject(error);
        }
      });

      // 这里必须持续监听 error。只监听一次的话，后续 error 事件会因为无人处理导致 Electron 进程崩溃。
      client.on("error", handleError);

      client.on("close", () => {
        const wasConnected = this.isConnected;
        this.isConnected = false;
        this.emitState();
        if (wasConnected && !this.isManualDisconnect) {
          this.pushSystemLog("与 MQTT 服务器断开连接");
        }
        this.isManualDisconnect = false;
      });

      client.on("message", (topic, payload) => {
        // MQTT.js 会统一给出 Buffer，这里按 UTF-8 展示，便于和原 WinForms 行为保持一致。
        this.pushLog({
          topic,
          message: payload.toString("utf8"),
          isSent: false,
          clientId,
          clientIp: getLocalIPv4(),
        });
      });
    });

    return this.getState();
  }

  async disconnect() {
    if (!this.client) {
      this.isConnected = false;
      this.emitState();
      return this.getState();
    }

    const currentClient = this.client;
    this.client = null;
    this.isManualDisconnect = true;
    this.isConnected = false;
    this.emitState();

    await new Promise((resolve) => {
      currentClient.end(false, {}, () => resolve());
    });

    this.pushSystemLog("已主动断开连接");
    return this.getState();
  }

  async subscribeAll() {
    const tasks = this.config.subscriptions.map((topic) => this.subscribeTopic(topic, false));
    await Promise.all(tasks);
  }

  async addSubscription(topic) {
    const normalizedTopic = String(topic || "").trim();
    if (!normalizedTopic) {
      throw new Error("订阅主题不能为空");
    }

    if (!this.config.subscriptions.includes(normalizedTopic)) {
      this.config.subscriptions = [...this.config.subscriptions, normalizedTopic];
      await this.saveConfig();
    }

    if (this.isConnected) {
      await this.subscribeTopic(normalizedTopic, true);
    }

    this.emitState();
    return this.getState();
  }

  async removeSubscription(topic) {
    const normalizedTopic = String(topic || "").trim();
    if (!normalizedTopic) {
      return this.getState();
    }

    this.config.subscriptions = this.config.subscriptions.filter((item) => item !== normalizedTopic);
    await this.saveConfig();

    if (this.isConnected && this.client) {
      await new Promise((resolve, reject) => {
        this.client.unsubscribe(normalizedTopic, (error) => {
          if (error) {
            reject(error);
            return;
          }
          this.pushSystemLog(`已取消订阅主题: ${normalizedTopic}`);
          resolve();
        });
      });
    }

    this.emitState();
    return this.getState();
  }

  async subscribeTopic(topic, emitLog) {
    if (!this.client || !this.isConnected) {
      return;
    }

    await new Promise((resolve, reject) => {
      this.client.subscribe(topic, { qos: 1 }, (error) => {
        if (error) {
          reject(error);
          return;
        }
        if (emitLog) {
          this.pushSystemLog(`已订阅主题: ${topic}`);
        }
        resolve();
      });
    });
  }

  async publish(payload) {
    if (!this.client || !this.isConnected) {
      throw new Error("请先连接到 MQTT 服务器");
    }

    const topic = String(payload.topic || "").trim();
    if (!topic) {
      throw new Error("请输入主题");
    }

    const messageType = Number(payload.messageType) || 0;
    const content = String(payload.message ?? "");
    const buffer = convertToPayload(content, messageType);

    await new Promise((resolve, reject) => {
      this.client.publish(topic, buffer, { qos: 1 }, (error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });

    const logItem = this.pushLog({
      topic,
      message: content,
      isSent: true,
      // 发送日志保留类型，前端“再次发送”才能按原载荷格式复用。
      messageType,
      clientId: this.client?.options?.clientId || this.config.clientId || "",
      clientIp: getLocalIPv4(),
    });
    await this.addPublishHistory(logItem);
  }

  async startServer(serverConfig) {
    const listenPort = Number(serverConfig?.serverListenPort ?? this.config.serverListenPort) || 1883;
    await this.updateConfig({
      serverListenPort: listenPort,
      serverUsername: String(serverConfig?.serverUsername ?? this.config.serverUsername ?? "").trim(),
      serverPassword: String(serverConfig?.serverPassword ?? this.config.serverPassword ?? ""),
    });

    if (this.isServerRunning) {
      if (this.config.serverListenPort === listenPort) {
        return this.getState();
      }
      await this.stopServer();
    }

    const broker = await Aedes.createBroker();
    const brokerSockets = new Set();
    const brokerServer = net.createServer((socket) => {
      // net.Server.close() 默认会等待已有连接自然断开；这里记录 socket，停止服务时主动销毁，避免按钮卡住。
      brokerSockets.add(socket);
      socket.once("close", () => brokerSockets.delete(socket));
      broker.handle(socket);
    });

    broker.authenticate = (client, username, password, callback) => {
      const expectedUsername = String(this.config.serverUsername || "").trim();
      const expectedPassword = String(this.config.serverPassword || "");
      const authEnabled = Boolean(expectedUsername || expectedPassword);

      // 服务端用户名/密码都留空时兼容原行为：允许匿名 MQTT 客户端连接。
      if (!authEnabled) {
        callback(null, true);
        return;
      }

      const actualUsername = String(username || "").trim();
      const actualPassword = password ? password.toString() : "";
      const isAuthorized = actualUsername === expectedUsername && actualPassword === expectedPassword;

      if (!isAuthorized) {
        this.pushSystemLog(`[服务端] 客户端认证失败: ${client?.id || "unknown"}`);
      }

      callback(null, isAuthorized);
    };

    broker.on("client", (client) => {
      this.serverClients.set(String(client?.id || "unknown"), this.createServerClientSnapshot(client));
      this.emitState();
      this.pushSystemLog(`[服务端] 客户端已连接: ${client?.id || "unknown"}`);
    });

    broker.on("clientDisconnect", (client) => {
      this.serverClients.delete(String(client?.id || "unknown"));
      this.emitState();
      this.pushSystemLog(`[服务端] 设备已断开连接: ${client?.id || "unknown"}`);
    });

    broker.on("subscribe", (_subscriptions, client) => {
      this.refreshServerClientSnapshot(client);
    });

    broker.on("unsubscribe", (_unsubscriptions, client) => {
      this.refreshServerClientSnapshot(client);
    });

    broker.on("clientError", (client, error) => {
      // 有些设备异常掉线会先触发 clientError，再触发 clientDisconnect；这里补充原因，方便在日志区域排查断连问题。
      this.pushSystemLog(`[服务端] 设备连接异常: ${client?.id || "unknown"}${error?.message ? `，原因: ${error.message}` : ""}`);
    });

    broker.on("publish", (packet, client) => {
      if (!client || !packet?.topic || packet.topic.startsWith("$SYS")) {
        return;
      }

      this.pushLog({
        topic: packet.topic,
        message: packet.payload ? packet.payload.toString("utf8") : "",
        isSent: false,
        clientId: client.id || "",
        clientIp: normalizeIpAddress(client.conn?.remoteAddress || ""),
      });
    });

    await new Promise((resolve, reject) => {
      const handleError = (error) => {
        brokerServer.removeListener("listening", handleListening);
        reject(error);
      };

      const handleListening = () => {
        brokerServer.removeListener("error", handleError);
        resolve();
      };

      brokerServer.once("error", handleError);
      brokerServer.once("listening", handleListening);
      brokerServer.listen(listenPort, "0.0.0.0");
    });

    brokerServer.on("close", () => {
      this.isServerRunning = false;
      this.emitState();
    });

    brokerServer.on("error", (error) => {
      this.pushSystemLog(`[服务端] 运行异常: ${error.message}`);
    });

    this.broker = broker;
    this.brokerServer = brokerServer;
    this.brokerSockets = brokerSockets;
    this.isServerRunning = true;
    this.emitState();
    this.pushSystemLog(`[服务端] 已启动，监听端口: ${listenPort}${this.config.serverUsername || this.config.serverPassword ? "，已启用用户名密码认证" : ""}`);
    return this.getState();
  }

  async stopServer() {
    const currentServer = this.brokerServer;
    const currentBroker = this.broker;
    const currentSockets = this.brokerSockets;

    this.brokerServer = null;
    this.broker = null;
    this.brokerSockets = new Set();
    this.serverClients.clear();

    if (!currentServer || !currentBroker) {
      this.isServerRunning = false;
      this.emitState();
      return this.getState();
    }

    this.isServerRunning = false;
    this.emitState();

    // 先断开已有设备连接，否则 close() 会一直等设备主动断开，按钮无法做到“立即停止”。
    for (const socket of currentSockets) {
      socket.destroy();
    }

    await new Promise((resolve) => {
      currentServer.close(() => resolve());
    });

    await new Promise((resolve) => {
      currentBroker.close(() => resolve());
    });

    this.isServerRunning = false;
    this.emitState();
    this.pushSystemLog("[服务端] 已停止");
    return this.getState();
  }

  async connectTcpClient(config) {
    if (this.tcpClientConnected || this.tcpClient) {
      await this.disconnectTcpClient();
    }

    const host = String(config?.host ?? this.config.tcpClientHost ?? "").trim();
    const port = Number(config?.port ?? this.config.tcpClientPort) || 9000;
    if (!host) {
      throw new Error("请输入 TCP 服务器地址");
    }

    await this.updateConfig({
      tcpClientHost: host,
      tcpClientPort: port,
    });

    const socket = new net.Socket();
    socket.setNoDelay(true);
    this.tcpClient = socket;
    this.tcpClientConnected = false;
    this.pushSystemLog(`[TCP 客户端] 正在连接 ${host}:${port}...`);

    await new Promise((resolve, reject) => {
      let connecting = true;

      const cleanup = () => {
        socket.removeListener("connect", handleConnect);
        socket.removeListener("error", handleConnectError);
        socket.removeListener("timeout", handleTimeout);
      };

      const handleConnect = () => {
        connecting = false;
        cleanup();
        this.tcpClientConnected = true;
        this.emitState();
        this.pushSystemLog(`[TCP 客户端] 已连接 ${host}:${port}`);
        resolve();
      };

      const handleConnectError = (error) => {
        if (!connecting) {
          this.pushSystemLog(`[TCP 客户端] 连接异常: ${error.message}`);
          return;
        }

        connecting = false;
        cleanup();
        this.tcpClient = null;
        this.tcpClientConnected = false;
        socket.destroy();
        this.emitState();
        reject(error);
      };

      const handleTimeout = () => {
        handleConnectError(new Error("TCP 连接超时"));
      };

      socket.once("connect", handleConnect);
      socket.once("error", handleConnectError);
      socket.once("timeout", handleTimeout);
      socket.setTimeout(5000);
      socket.connect(port, host);
    });

    socket.setTimeout(0);
    socket.on("data", (chunk) => {
      this.pushLog({
        topic: "TCP 客户端",
        message: formatReceivedPayload(chunk),
        isSent: false,
        clientId: `${host}:${port}`,
        clientIp: normalizeIpAddress(socket.remoteAddress || host),
      });
    });

    socket.on("error", (error) => {
      this.pushSystemLog(`[TCP 客户端] 运行异常: ${error.message}`);
    });

    socket.on("close", () => {
      const wasConnected = this.tcpClientConnected;
      if (this.tcpClient === socket) {
        this.tcpClient = null;
      }
      this.tcpClientConnected = false;
      this.emitState();
      if (wasConnected) {
        this.pushSystemLog("[TCP 客户端] 已断开");
      }
    });

    return this.getState();
  }

  async disconnectTcpClient() {
    const socket = this.tcpClient;
    this.tcpClient = null;
    this.tcpClientConnected = false;
    this.emitState();

    if (!socket) {
      return this.getState();
    }

    await closeTcpSocket(socket);
    this.pushSystemLog("[TCP 客户端] 已主动断开");
    return this.getState();
  }

  async sendTcpClient(payload) {
    const ipRange = String(payload?.ipRange || "").trim();
    if (ipRange) {
      // IP 段群发使用短连接逐个发送，避免破坏原来的 TCP 客户端长连接状态。
      const port = Number(payload?.port ?? this.config.tcpClientPort) || 9000;
      if (port < 1 || port > 65535) {
        throw new Error("端口范围必须是 1-65535");
      }

      const messageType = Number(payload?.messageType) || 0;
      const content = String(payload?.message ?? "");
      const buffer = convertToPayload(content, messageType);
      const targets = expandIpRange(ipRange);
      const result = await sendTcpBatch(targets, port, buffer);

      this.pushLog({
        topic: "TCP 客户端",
        message: content,
        isSent: true,
        messageType,
        clientId: `${ipRange}:${port}`,
        clientIp: getLocalIPv4(),
      });
      this.pushSystemLog(`[TCP 客户端] IP 段发送完成：成功 ${result.sent}/${result.total}，失败 ${result.failed}`);
      return result;
    }

    if (!this.tcpClient || !this.tcpClientConnected) {
      throw new Error("请先连接 TCP 服务器");
    }

    const messageType = Number(payload?.messageType) || 0;
    const content = String(payload?.message ?? "");
    const buffer = convertToPayload(content, messageType);

    await writeTcpSocket(this.tcpClient, buffer);
    this.pushLog({
      topic: "TCP 客户端",
      message: content,
      isSent: true,
      messageType,
      clientId: `${this.tcpClient.remoteAddress || this.config.tcpClientHost}:${this.tcpClient.remotePort || this.config.tcpClientPort}`,
      clientIp: getLocalIPv4(),
    });
    return { sent: 1, total: 1, failed: 0 };
  }

  async startTcpServer(config) {
    const listenPort = Number(config?.port ?? this.config.tcpServerListenPort) || 9000;

    if (this.isTcpServerRunning) {
      if (Number(this.config.tcpServerListenPort) === listenPort) {
        return this.getState();
      }
      await this.stopTcpServer();
    }

    await this.updateConfig({ tcpServerListenPort: listenPort });

    const server = net.createServer((socket) => {
      socket.setNoDelay(true);
      const id = createTcpClientId(socket);
      this.tcpServerSockets.add(socket);
      this.tcpServerClients.set(id, {
        id,
        remoteAddress: normalizeIpAddress(socket.remoteAddress || ""),
        remotePort: socket.remotePort || "",
        connectedAt: new Date().toISOString(),
        connectedAtMs: Date.now(),
      });
      this.emitState();
      this.pushSystemLog(`[TCP 服务端] 客户端已连接: ${id}`);

      socket.on("data", (chunk) => {
        this.pushLog({
          topic: "TCP 服务端",
          message: formatReceivedPayload(chunk),
          isSent: false,
          clientId: id,
          clientIp: normalizeIpAddress(socket.remoteAddress || ""),
        });
      });

      socket.on("error", (error) => {
        this.pushSystemLog(`[TCP 服务端] 客户端异常 ${id}: ${error.message}`);
      });

      socket.on("close", () => {
        this.tcpServerSockets.delete(socket);
        this.tcpServerClients.delete(id);
        this.emitState();
        this.pushSystemLog(`[TCP 服务端] 客户端已断开: ${id}`);
      });
    });

    await new Promise((resolve, reject) => {
      const handleError = (error) => {
        server.removeListener("listening", handleListening);
        reject(error);
      };

      const handleListening = () => {
        server.removeListener("error", handleError);
        resolve();
      };

      server.once("error", handleError);
      server.once("listening", handleListening);
      server.listen(listenPort, "0.0.0.0");
    });

    server.on("error", (error) => {
      this.pushSystemLog(`[TCP 服务端] 运行异常: ${error.message}`);
    });

    server.on("close", () => {
      this.isTcpServerRunning = false;
      this.emitState();
    });

    this.tcpServer = server;
    this.isTcpServerRunning = true;
    this.emitState();
    this.pushSystemLog(`[TCP 服务端] 已启动，监听端口: ${listenPort}`);
    return this.getState();
  }

  async stopTcpServer() {
    const server = this.tcpServer;
    const sockets = this.tcpServerSockets;
    this.tcpServer = null;
    this.tcpServerSockets = new Set();
    this.tcpServerClients.clear();
    this.isTcpServerRunning = false;
    this.emitState();

    if (!server) {
      return this.getState();
    }

    for (const socket of sockets) {
      socket.destroy();
    }

    await new Promise((resolve) => {
      server.close(() => resolve());
    });

    this.pushSystemLog("[TCP 服务端] 已停止");
    return this.getState();
  }

  async sendTcpServer(payload) {
    if (!this.isTcpServerRunning) {
      throw new Error("请先启动 TCP 服务端");
    }

    const targetClientId = String(payload?.clientId || "").trim();
    const socketEntries = [...this.tcpServerSockets].map((socket) => [createTcpClientId(socket), socket]);
    const targets = targetClientId
      ? socketEntries.filter(([id]) => id === targetClientId).map(([, socket]) => socket)
      : socketEntries.map(([, socket]) => socket);

    if (!targets.length) {
      throw new Error(targetClientId ? "未找到指定 TCP 客户端" : "暂无 TCP 客户端连接");
    }

    const messageType = Number(payload?.messageType) || 0;
    const content = String(payload?.message ?? "");
    const buffer = convertToPayload(content, messageType);

    await Promise.all(targets.map((socket) => writeTcpSocket(socket, buffer)));
    this.pushLog({
      topic: "TCP 服务端",
      message: content,
      isSent: true,
      messageType,
      clientId: targetClientId || `广播 ${targets.length} 个客户端`,
      clientIp: getLocalIPv4(),
    });
    return { sent: targets.length, total: targets.length, failed: 0 };
  }

  async openUdpClient(config) {
    if (this.udpClient) {
      await this.closeUdpClient();
    }

    const host = String(config?.host ?? this.config.udpClientHost ?? "").trim();
    const port = Number(config?.port ?? this.config.udpClientPort) || 9000;
    const localPort = Number(config?.localPort ?? this.config.udpClientLocalPort) || 0;

    await this.updateConfig({
      udpClientHost: host,
      udpClientPort: port,
      udpClientLocalPort: localPort,
    });

    const socket = dgram.createSocket("udp4");
    this.udpClient = socket;
    this.udpClientReady = false;

    socket.on("message", (message, rinfo) => {
      this.pushLog({
        topic: "UDP 客户端",
        message: formatReceivedPayload(message),
        isSent: false,
        clientId: `${rinfo.address}:${rinfo.port}`,
        clientIp: normalizeIpAddress(rinfo.address),
      });
    });

    socket.on("error", (error) => {
      this.pushSystemLog(`[UDP 客户端] 运行异常: ${error.message}`);
    });

    socket.on("close", () => {
      if (this.udpClient === socket) {
        this.udpClient = null;
      }
      this.udpClientReady = false;
      this.emitState();
    });

    await bindUdpSocket(socket, localPort);
    this.udpClientReady = true;
    this.emitState();
    const targetText = host ? `${host}:${port}` : "发送时指定";
    this.pushSystemLog(`[UDP 客户端] 已打开，本地端口: ${socket.address().port}，目标: ${targetText}`);
    return this.getState();
  }

  async closeUdpClient() {
    const socket = this.udpClient;
    this.udpClient = null;
    this.udpClientReady = false;
    this.emitState();

    if (socket) {
      await closeUdpSocket(socket);
      this.pushSystemLog("[UDP 客户端] 已关闭");
    }

    return this.getState();
  }

  async sendUdpClient(payload) {
    if (!this.udpClient || !this.udpClientReady) {
      throw new Error("请先打开 UDP 客户端");
    }

    const ipRange = String(payload?.ipRange || "").trim();
    const host = String(payload?.host ?? this.config.udpClientHost ?? "").trim();
    const port = Number(payload?.port ?? this.config.udpClientPort) || 9000;
    if (!ipRange && !host) {
      throw new Error("请输入 UDP 目标地址");
    }

    const messageType = Number(payload?.messageType) || 0;
    const content = String(payload?.message ?? "");
    const buffer = convertToPayload(content, messageType);

    if (ipRange) {
      // UDP 客户端只需要一个本地 socket，可以对同一端口下的多个 IP 逐个投递。
      const targets = expandIpRange(ipRange);
      const result = await sendUdpBatch(this.udpClient, targets, port, buffer);
      this.pushLog({
        topic: "UDP 客户端",
        message: content,
        isSent: true,
        messageType,
        clientId: `${ipRange}:${port}`,
        clientIp: getLocalIPv4(),
      });
      this.pushSystemLog(`[UDP 客户端] IP 段发送完成：成功 ${result.sent}/${result.total}，失败 ${result.failed}`);
      return result;
    }

    await sendUdpMessage(this.udpClient, buffer, port, host);
    this.pushLog({
      topic: "UDP 客户端",
      message: content,
      isSent: true,
      messageType,
      clientId: `${host}:${port}`,
      clientIp: getLocalIPv4(),
    });
    return { sent: 1, total: 1, failed: 0 };
  }

  async startUdpServer(config) {
    const listenPort = Number(config?.port ?? this.config.udpServerListenPort) || 9000;

    if (this.isUdpServerRunning) {
      if (Number(this.config.udpServerListenPort) === listenPort) {
        return this.getState();
      }
      await this.stopUdpServer();
    }

    await this.updateConfig({ udpServerListenPort: listenPort });

    const socket = dgram.createSocket("udp4");
    this.udpServer = socket;
    this.isUdpServerRunning = false;

    socket.on("message", (message, rinfo) => {
      this.pushLog({
        topic: "UDP 服务端",
        message: formatReceivedPayload(message),
        isSent: false,
        clientId: `${rinfo.address}:${rinfo.port}`,
        clientIp: normalizeIpAddress(rinfo.address),
      });
    });

    socket.on("error", (error) => {
      this.pushSystemLog(`[UDP 服务端] 运行异常: ${error.message}`);
    });

    socket.on("close", () => {
      if (this.udpServer === socket) {
        this.udpServer = null;
      }
      this.isUdpServerRunning = false;
      this.emitState();
    });

    await bindUdpSocket(socket, listenPort);
    this.isUdpServerRunning = true;
    this.emitState();
    this.pushSystemLog(`[UDP 服务端] 已启动，监听端口: ${listenPort}`);
    return this.getState();
  }

  async stopUdpServer() {
    const socket = this.udpServer;
    this.udpServer = null;
    this.isUdpServerRunning = false;
    this.emitState();

    if (socket) {
      await closeUdpSocket(socket);
      this.pushSystemLog("[UDP 服务端] 已停止");
    }

    return this.getState();
  }

  async sendUdpServer(payload) {
    if (!this.udpServer || !this.isUdpServerRunning) {
      throw new Error("请先启动 UDP 服务端");
    }

    const host = String(payload?.host || "").trim();
    const port = Number(payload?.port) || 0;
    if (!host || port < 1 || port > 65535) {
      throw new Error("请输入有效的 UDP 目标地址和端口");
    }

    const messageType = Number(payload?.messageType) || 0;
    const content = String(payload?.message ?? "");
    const buffer = convertToPayload(content, messageType);

    await sendUdpMessage(this.udpServer, buffer, port, host);
    this.pushLog({
      topic: "UDP 服务端",
      message: content,
      isSent: true,
      messageType,
      clientId: `${host}:${port}`,
      clientIp: getLocalIPv4(),
    });
    return { sent: 1, total: 1, failed: 0 };
  }

  async pingNetworkTargets(payload) {
    const source = String(payload?.source || "TCP 客户端");
    const ipRange = String(payload?.ipRange || "").trim();
    const host = String(payload?.host || "").trim();
    const targets = ipRange ? expandIpRange(ipRange) : [host].filter(Boolean);

    if (!targets.length) {
      throw new Error("请输入要 Ping 的目标地址或 IP 段");
    }

    this.pushLog({
      topic: "TCP/UDP Ping",
      message: `开始 Ping 检测：${ipRange || host}，共 ${targets.length} 个目标`,
      isSent: false,
      clientId: source,
      clientIp: getLocalIPv4(),
    });

    let reachable = 0;
    const results = [];

    await runConcurrent(targets, NETWORK_BATCH_SEND_CONCURRENCY, async (target) => {
      const pingResult = await pingHostReachable(target);
      if (pingResult.reachable) {
        reachable += 1;
      }

      const result = {
        ip: target,
        reachable: pingResult.reachable,
        latencyMs: pingResult.latencyMs,
      };
      results.push(result);

      this.pushLog({
        topic: "TCP/UDP Ping",
        message: `${target}：${pingResult.reachable ? `通，延迟 ${formatPingLatency(pingResult.latencyMs)}` : "不通，超时"}`,
        isSent: false,
        clientId: source,
        clientIp: target,
      });
    });

    this.pushLog({
      topic: "TCP/UDP Ping",
      message: `Ping 检测完成：通 ${reachable}/${targets.length}，不通 ${targets.length - reachable}`,
      isSent: false,
      clientId: source,
      clientIp: getLocalIPv4(),
    });

    return {
      total: targets.length,
      reachable,
      unreachable: targets.length - reachable,
      results: results.sort((left, right) => {
        const leftIp = ipv4ToNumber(left.ip) ?? 0;
        const rightIp = ipv4ToNumber(right.ip) ?? 0;
        return leftIp - rightIp;
      }),
    };
  }

  async startHttpServer(config) {
    const listenPort = Number(config?.port ?? this.config.httpServerListenPort) || 8080;

    if (this.isHttpServerRunning) {
      if (Number(this.config.httpServerListenPort) === listenPort) {
        return this.getState();
      }
      await this.stopHttpServer();
    }

    await this.updateConfig({ httpServerListenPort: listenPort });

    const server = http.createServer(async (request, response) => {
      try {
        const requestInfo = await collectHttpRequestInfo(request);
        this.sendToRenderer("http:request", requestInfo);

        response.writeHead(200, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify({
          ok: true,
          receivedAt: requestInfo.time,
          method: requestInfo.method,
          path: requestInfo.path,
        }));
      } catch (error) {
        const statusCode = error.code === "HTTP_BODY_TOO_LARGE" ? 413 : 500;
        response.writeHead(statusCode, {
          "content-type": "application/json; charset=utf-8",
        });
        response.end(JSON.stringify({
          ok: false,
          error: error.message,
        }));
        this.pushSystemLog(`[HTTP 服务] 请求处理失败: ${error.message}`);
      }
    });

    await new Promise((resolve, reject) => {
      const handleError = (error) => {
        server.removeListener("listening", handleListening);
        reject(error);
      };

      const handleListening = () => {
        server.removeListener("error", handleError);
        resolve();
      };

      server.once("error", handleError);
      server.once("listening", handleListening);
      server.listen(listenPort, "0.0.0.0");
    });

    server.on("error", (error) => {
      this.pushSystemLog(`[HTTP 服务] 运行异常: ${error.message}`);
    });

    server.on("close", () => {
      this.isHttpServerRunning = false;
      this.emitState();
    });

    this.httpServer = server;
    this.isHttpServerRunning = true;
    this.emitState();
    this.pushSystemLog(`[HTTP 服务] 已启动，全网监听: 0.0.0.0:${listenPort}`);
    return this.getState();
  }

  async stopHttpServer() {
    const server = this.httpServer;
    this.httpServer = null;
    this.isHttpServerRunning = false;
    this.emitState();

    if (!server) {
      return this.getState();
    }

    await new Promise((resolve) => {
      server.close(() => resolve());
    });

    this.pushSystemLog("[HTTP 服务] 已停止");
    return this.getState();
  }

  pushWebSocketLog(message) {
    this.pushLog({
      topic: "WebSocket 系统",
      message,
      isSent: false,
      clientId: "系统",
      clientIp: "本机",
    });
  }

  pushWebSocketServerLog(message) {
    this.pushLog({
      topic: "WebSocket 服务端系统",
      message,
      isSent: false,
      clientId: "系统",
      clientIp: "本机",
    });
  }

  async connectWebSocket(payload) {
    if (this.webSocketClient || this.webSocketConnected) {
      await this.disconnectWebSocket();
    }

    const url = String(payload?.url ?? this.config.websocketUrl ?? "").trim();
    validateWebSocketUrl(url);
    const messageType = Number(payload?.messageType ?? this.config.websocketMessageType) || 1;

    await this.updateConfig({
      websocketUrl: url,
      websocketMessageType: messageType,
    });

    const socket = new WebSocket(url, {
      handshakeTimeout: 5000,
    });
    this.webSocketClient = socket;
    this.webSocketConnected = false;
    this.emitState();
    this.pushWebSocketLog(`正在连接 ${url}...`);

    await new Promise((resolve, reject) => {
      let connecting = true;

      const cleanup = () => {
        socket.removeListener("open", handleOpen);
        socket.removeListener("error", handleConnectError);
      };

      const handleOpen = () => {
        connecting = false;
        cleanup();
        this.webSocketConnected = true;
        this.emitState();
        this.pushWebSocketLog(`已连接 ${url}`);
        resolve();
      };

      const handleConnectError = (error) => {
        if (!connecting) {
          this.pushWebSocketLog(`运行异常: ${error.message}`);
          return;
        }

        connecting = false;
        cleanup();
        this.webSocketClient = null;
        this.webSocketConnected = false;
        this.emitState();
        try {
          socket.terminate();
        } catch {
          // WebSocket 握手失败时 socket 可能已经关闭，这里只兜底清理状态。
        }
        reject(error);
      };

      socket.once("open", handleOpen);
      socket.once("error", handleConnectError);
    });

    socket.on("message", (data) => {
      this.pushLog({
        topic: "WebSocket",
        message: formatReceivedPayload(normalizeWebSocketData(data)),
        isSent: false,
        messageType: 0,
        clientId: url,
        clientIp: getWebSocketHost(url),
      });
    });

    socket.on("error", (error) => {
      this.pushWebSocketLog(`运行异常: ${error.message}`);
    });

    socket.on("close", (code, reason) => {
      const wasConnected = this.webSocketConnected;
      if (this.webSocketClient === socket) {
        this.webSocketClient = null;
      }
      this.webSocketConnected = false;
      this.emitState();

      if (wasConnected) {
        const reasonText = reason?.length ? `，原因：${reason.toString("utf8")}` : "";
        this.pushWebSocketLog(`已断开，代码：${code}${reasonText}`);
      }
    });

    return this.getState();
  }

  async disconnectWebSocket() {
    const socket = this.webSocketClient;
    this.webSocketClient = null;
    this.webSocketConnected = false;
    this.emitState();

    if (!socket) {
      return this.getState();
    }

    await closeWebSocket(socket);
    this.pushWebSocketLog("已主动断开");
    return this.getState();
  }

  async sendWebSocket(payload) {
    if (!this.webSocketClient || !this.webSocketConnected || this.webSocketClient.readyState !== WebSocket.OPEN) {
      throw new Error("请先连接 WebSocket 服务");
    }

    const messageType = Number(payload?.messageType ?? this.config.websocketMessageType) || 0;
    const content = String(payload?.message ?? "");
    const buffer = convertToPayload(content, messageType);

    await new Promise((resolve, reject) => {
      this.webSocketClient.send(buffer, (error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });

    const url = this.config.websocketUrl || "";
    this.pushLog({
      topic: "WebSocket",
      message: content,
      isSent: true,
      messageType,
      clientId: url,
      clientIp: getWebSocketHost(url),
    });
    return { sent: 1, total: 1, failed: 0 };
  }

  async startWebSocketServer(payload) {
    const listenPort = Number(payload?.port ?? this.config.websocketServerListenPort) || 8081;
    if (listenPort < 1 || listenPort > 65535) {
      throw new Error("端口范围必须是 1-65535");
    }

    if (this.isWebSocketServerRunning) {
      if (Number(this.config.websocketServerListenPort) === listenPort) {
        return this.getState();
      }
      await this.stopWebSocketServer();
    }

    await this.updateConfig({ websocketServerListenPort: listenPort });

    const server = new WebSocket.Server({
      host: "0.0.0.0",
      port: listenPort,
    });

    this.webSocketServer = server;
    this.webSocketServerClients.clear();
    this.isWebSocketServerRunning = false;

    server.on("connection", (socket, request) => {
      const id = createWebSocketServerClientId(request);
      const remoteAddress = normalizeIpAddress(request.socket.remoteAddress || "");
      const remotePort = request.socket.remotePort || "";
      const pathText = request.url || "/";
      socket.__mqttDemoWebSocketClientId = id;

      this.webSocketServerClients.set(id, {
        id,
        remoteAddress,
        remotePort,
        path: pathText,
        connectedAt: new Date().toISOString(),
        connectedAtMs: Date.now(),
      });
      this.emitState();
      this.pushWebSocketServerLog(`客户端已连接: ${id}`);

      socket.on("message", (data) => {
        this.pushLog({
          topic: "WebSocket 服务端",
          message: formatReceivedPayload(normalizeWebSocketData(data)),
          isSent: false,
          messageType: 0,
          clientId: id,
          clientIp: remoteAddress,
        });
      });

      socket.on("error", (error) => {
        this.pushWebSocketServerLog(`客户端异常 ${id}: ${error.message}`);
      });

      socket.on("close", (code, reason) => {
        this.webSocketServerClients.delete(id);
        this.emitState();
        const reasonText = reason?.length ? `，原因：${reason.toString("utf8")}` : "";
        this.pushWebSocketServerLog(`客户端已断开: ${id}，代码：${code}${reasonText}`);
      });
    });

    await new Promise((resolve, reject) => {
      const handleError = (error) => {
        server.removeListener("listening", handleListening);
        reject(error);
      };

      const handleListening = () => {
        server.removeListener("error", handleError);
        resolve();
      };

      server.once("error", handleError);
      server.once("listening", handleListening);
    });

    server.on("error", (error) => {
      this.pushWebSocketServerLog(`运行异常: ${error.message}`);
    });

    server.on("close", () => {
      this.isWebSocketServerRunning = false;
      this.webSocketServerClients.clear();
      this.emitState();
    });

    this.isWebSocketServerRunning = true;
    this.emitState();
    this.pushWebSocketServerLog(`已启动，全网监听: 0.0.0.0:${listenPort}`);
    return this.getState();
  }

  async stopWebSocketServer() {
    const server = this.webSocketServer;
    this.webSocketServer = null;
    this.isWebSocketServerRunning = false;
    this.webSocketServerClients.clear();
    this.emitState();

    if (!server) {
      return this.getState();
    }

    await closeWebSocketServer(server);
    this.pushWebSocketServerLog("已停止");
    return this.getState();
  }

  async sendWebSocketServer(payload) {
    if (!this.webSocketServer || !this.isWebSocketServerRunning) {
      throw new Error("请先启动 WebSocket 服务端");
    }

    const targetClientId = String(payload?.clientId || "").trim();
    const clients = [...this.webSocketServer.clients]
      .filter((socket) => socket.readyState === WebSocket.OPEN)
      .map((socket) => {
        const id = socket.__mqttDemoWebSocketClientId || "";
        return { id, socket };
      })
      .filter((item) => item.id);
    const targets = targetClientId
      ? clients.filter((item) => item.id === targetClientId)
      : clients;

    if (!targets.length) {
      throw new Error(targetClientId ? "未找到指定 WebSocket 客户端" : "暂无 WebSocket 客户端连接");
    }

    const messageType = Number(payload?.messageType ?? this.config.websocketMessageType) || 0;
    const content = String(payload?.message ?? "");
    const buffer = convertToPayload(content, messageType);

    await Promise.all(targets.map(({ socket }) => sendWebSocketRaw(socket, buffer)));
    this.pushLog({
      topic: "WebSocket 服务端",
      message: content,
      isSent: true,
      messageType,
      clientId: targetClientId || `广播 ${targets.length} 个客户端`,
      clientIp: getLocalIPv4(),
    });
    return { sent: targets.length, total: targets.length, failed: 0 };
  }

  async checkPortOpen(ip, port) {
    return new Promise((resolve) => {
      const timeout = 1000;
      const socket = new net.Socket();
      socket.setTimeout(timeout);

      socket.on('connect', () => {
        socket.destroy();
        resolve(true);
      });

      socket.on('timeout', () => {
        socket.destroy();
        resolve(false);
      });

      socket.on('error', () => {
        socket.destroy();
        resolve(false);
      });

      socket.connect(port, ip);
    });
  }

  async scanLan(ipRange) {
    if (this.activeLanScan) {
      throw new Error("局域网扫描正在进行中");
    }

    const targets = expandIpRange(ipRange);
    const scanId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    let completed = 0;
    const devices = [];
    const previousDeviceKeys = new Set(this.lanScanState.devices.flatMap((device) => [
      device.mac ? `mac:${device.mac}` : "",
      device.ip ? `ip:${device.ip}` : "",
    ].filter(Boolean)));

    this.activeLanScan = scanId;
    this.sendToRenderer("lan-scan:progress", {
      scanId,
      ipRange,
      total: targets.length,
      completed,
      percent: 0,
      devices: [],
      isScanning: true,
    });

    try {
      await runConcurrent(targets, LAN_SCAN_CONCURRENCY, async (ip) => {
        const device = await scanLanHost(ip);
        completed += 1;

        if (device) {
          devices.push({
            ...device,
            isNew: !previousDeviceKeys.has(`mac:${device.mac}`) && !previousDeviceKeys.has(`ip:${device.ip}`),
          });
        }

        // 扫描主机较多时控制进度推送频率，避免 UI 被 IPC 刷屏。
        if (device || completed === targets.length || completed % 8 === 0) {
          this.sendToRenderer("lan-scan:progress", {
            scanId,
            ipRange,
            total: targets.length,
            completed,
            percent: Math.round((completed / targets.length) * 100),
            devices: sortLanScanDevices(devices),
            isScanning: completed < targets.length,
          });
        }
      });

      this.lanScanState = {
        ipRange,
        scannedAt: new Date().toISOString(),
        devices: sortLanScanDevices(devices),
      };
      await this.saveLanScanHistory();

      const payload = {
        ...this.lanScanState,
        total: targets.length,
        completed: targets.length,
        percent: 100,
        isScanning: false,
      };
      this.sendToRenderer("lan-scan:done", payload);
      this.emitState();
      return payload;
    } finally {
      this.activeLanScan = null;
    }
  }
}

function convertToPayload(content, messageType) {
  if (messageType === 3) {
    const normalized = content.replace(/\s+/g, "");
    if (!normalized || normalized.length % 4 !== 0 || !/^[A-Za-z0-9+/]+=*$/.test(normalized)) {
      throw new Error("Base64 数据格式错误，请输入有效的 Base64 字符串");
    }
    return Buffer.from(normalized, "base64");
  }

  if (messageType === 4) {
    const sanitized = content.replace(/\s|-/g, "").replace(/0x/gi, "");
    if (!sanitized || sanitized.length % 2 !== 0) {
      throw new Error("十六进制字符串长度必须是偶数");
    }
    return Buffer.from(sanitized, "hex");
  }

  return Buffer.from(content, "utf8");
}

function validateWebSocketUrl(url) {
  if (!url) {
    throw new Error("请输入 WebSocket 地址");
  }

  let parsed = null;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("WebSocket 地址格式错误，例如：ws://localhost:8080");
  }

  if (parsed.protocol !== "ws:" && parsed.protocol !== "wss:") {
    throw new Error("WebSocket 地址必须以 ws:// 或 wss:// 开头");
  }
}

function getWebSocketHost(url) {
  try {
    return new URL(url).host || "未知";
  } catch {
    return "未知";
  }
}

function createWebSocketServerClientId(request) {
  const address = normalizeIpAddress(request?.socket?.remoteAddress || "");
  const port = request?.socket?.remotePort || "";
  return `${address || "unknown"}:${port || "0"}`;
}

function normalizeWebSocketData(data) {
  if (Buffer.isBuffer(data)) {
    return data;
  }

  if (Array.isArray(data)) {
    return Buffer.concat(data.map((item) => Buffer.isBuffer(item) ? item : Buffer.from(item)));
  }

  if (data instanceof ArrayBuffer) {
    return Buffer.from(data);
  }

  return Buffer.from(String(data ?? ""), "utf8");
}

function sendWebSocketRaw(socket, payload) {
  return new Promise((resolve, reject) => {
    socket.send(payload, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function closeWebSocket(socket) {
  return new Promise((resolve) => {
    if (socket.readyState === WebSocket.CLOSED) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      try {
        socket.terminate();
      } catch {
        // terminate 只是兜底关闭，异常不影响应用状态回收。
      }
      resolve();
    }, 800);

    socket.once("close", () => {
      clearTimeout(timer);
      resolve();
    });

    try {
      socket.close(1000, "client disconnect");
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

function closeWebSocketServer(server) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) {
        return;
      }
      settled = true;
      resolve();
    };

    for (const socket of server.clients || []) {
      try {
        socket.close(1001, "server stopped");
      } catch {
        try {
          socket.terminate();
        } catch {
          // 单个客户端关闭失败不影响服务端整体释放。
        }
      }
    }

    const timer = setTimeout(() => {
      for (const socket of server.clients || []) {
        try {
          socket.terminate();
        } catch {
          // 超时兜底关闭客户端连接。
        }
      }
      finish();
    }, 800);

    server.close(() => {
      clearTimeout(timer);
      finish();
    });
  });
}

function formatReceivedPayload(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return String(buffer ?? "");
  }

  return buffer.toString("utf8");
}

async function collectHttpRequestInfo(request) {
  const bodyBuffer = await readHttpRequestBody(request);
  const bodyText = bodyBuffer.toString("utf8");
  const host = request.headers.host || `localhost:${request.socket.localPort || ""}`;
  const requestUrl = new URL(request.url || "/", `http://${host}`);
  const contentType = String(request.headers["content-type"] || "");
  const bodyParams = parseHttpBodyParams(bodyText, contentType);

  return {
    time: new Date().toISOString(),
    method: String(request.method || "GET").toUpperCase(),
    url: request.url || "/",
    path: requestUrl.pathname,
    query: Object.fromEntries(requestUrl.searchParams.entries()),
    headers: { ...request.headers },
    body: bodyText,
    bodyParams,
    remoteAddress: normalizeIpAddress(request.socket.remoteAddress || ""),
    remotePort: request.socket.remotePort || "",
    localPort: request.socket.localPort || "",
    contentType,
  };
}

function readHttpRequestBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    request.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_HTTP_BODY_BYTES) {
        // 主动销毁超大请求，避免调试工具被意外的大文件上传拖慢或占满内存。
        const error = new Error(`HTTP 请求体超过 ${Math.floor(MAX_HTTP_BODY_BYTES / 1024 / 1024)}MB 限制`);
        error.code = "HTTP_BODY_TOO_LARGE";
        request.destroy(error);
        reject(error);
        return;
      }

      chunks.push(chunk);
    });

    request.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    request.on("error", reject);
  });
}

function parseHttpBodyParams(bodyText, contentType) {
  const text = String(bodyText || "");
  if (!text) {
    return {};
  }

  const normalizedContentType = String(contentType || "").toLowerCase();
  if (normalizedContentType.includes("application/json")) {
    try {
      const parsed = JSON.parse(text);
      return parsed && typeof parsed === "object" ? parsed : { value: parsed };
    } catch {
      return {};
    }
  }

  if (normalizedContentType.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(text).entries());
  }

  return {};
}

function createTcpClientId(socket) {
  return `${normalizeIpAddress(socket.remoteAddress || "")}:${socket.remotePort || ""}`;
}

function writeTcpSocket(socket, buffer) {
  return new Promise((resolve, reject) => {
    socket.write(buffer, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function writeTcpOneShot(host, port, buffer) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (error) => {
      if (settled) {
        return;
      }

      settled = true;
      socket.removeAllListeners("connect");
      socket.removeAllListeners("error");
      socket.removeAllListeners("timeout");

      if (error) {
        socket.destroy();
        reject(error);
        return;
      }

      socket.end(() => resolve());
    };

    socket.setNoDelay(true);
    socket.setTimeout(TCP_BATCH_CONNECT_TIMEOUT);
    socket.once("connect", () => {
      socket.write(buffer, (error) => finish(error || null));
    });
    socket.once("error", finish);
    socket.once("timeout", () => finish(new Error("TCP 连接超时")));
    socket.connect(port, host);
  });
}

async function sendTcpBatch(targets, port, buffer) {
  const failures = [];
  await runConcurrent(targets, NETWORK_BATCH_SEND_CONCURRENCY, async (host) => {
    try {
      await writeTcpOneShot(host, port, buffer);
    } catch (error) {
      failures.push({ host, message: error.message });
    }
  });

  return {
    total: targets.length,
    sent: targets.length - failures.length,
    failed: failures.length,
    failures,
  };
}

function closeTcpSocket(socket) {
  return new Promise((resolve) => {
    if (socket.destroyed) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      socket.destroy();
      resolve();
    }, 500);

    socket.once("close", () => {
      clearTimeout(timer);
      resolve();
    });
    socket.end();
  });
}

function bindUdpSocket(socket, port) {
  return new Promise((resolve, reject) => {
    const handleError = (error) => {
      socket.removeListener("listening", handleListening);
      reject(error);
    };

    const handleListening = () => {
      socket.removeListener("error", handleError);
      resolve();
    };

    socket.once("error", handleError);
    socket.once("listening", handleListening);
    socket.bind(port || 0, "0.0.0.0");
  });
}

function sendUdpMessage(socket, buffer, port, host) {
  return new Promise((resolve, reject) => {
    socket.send(buffer, port, host, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

async function sendUdpBatch(socket, targets, port, buffer) {
  const failures = [];
  await runConcurrent(targets, NETWORK_BATCH_SEND_CONCURRENCY, async (host) => {
    try {
      await sendUdpMessage(socket, buffer, port, host);
    } catch (error) {
      failures.push({ host, message: error.message });
    }
  });

  return {
    total: targets.length,
    sent: targets.length - failures.length,
    failed: failures.length,
    failures,
  };
}

function closeUdpSocket(socket) {
  return new Promise((resolve) => {
    try {
      socket.once("close", resolve);
      socket.close();
    } catch {
      resolve();
    }
  });
}

function normalizeLanScanDevices(devices) {
  if (!Array.isArray(devices)) {
    return [];
  }

  return sortLanScanDevices(devices
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      hostname: String(item.hostname || "未解析"),
      type: String(item.type || "未知设备"),
      ip: String(item.ip || ""),
      mac: String(item.mac || ""),
      isNew: Boolean(item.isNew),
      discoveredAt: String(item.discoveredAt || ""),
    }))
    .filter((item) => item.ip));
}

function normalizeNetworkTargetMode(value) {
  return value === "range" ? "range" : "single";
}

function expandIpRange(input) {
  const text = String(input || "").trim();
  const match = text.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*-\s*(?:(\d{1,3}(?:\.\d{1,3}){3})|(\d{1,3}))$/);
  if (!match) {
    throw new Error("IP 段格式错误，例如：10.0.3.1-10.0.3.254");
  }

  const startIp = match[1];
  const endIp = match[2] || `${startIp.split(".").slice(0, 3).join(".")}.${match[3]}`;
  const start = ipv4ToNumber(startIp);
  const end = ipv4ToNumber(endIp);

  if (start === null || end === null || end < start) {
    throw new Error("IP 段范围无效");
  }

  const count = end - start + 1;
  if (count > MAX_LAN_SCAN_HOSTS) {
    throw new Error(`一次最多扫描 ${MAX_LAN_SCAN_HOSTS} 个地址，请缩小 IP 段`);
  }

  return Array.from({ length: count }, (_, index) => numberToIpv4(start + index));
}

function ipv4ToNumber(ip) {
  const parts = String(ip).split(".").map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return null;
  }

  return parts.reduce((total, part) => (total << 8) + part, 0) >>> 0;
}

function numberToIpv4(value) {
  return [
    (value >>> 24) & 255,
    (value >>> 16) & 255,
    (value >>> 8) & 255,
    value & 255,
  ].join(".");
}

async function runConcurrent(items, limit, worker) {
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      await worker(items[currentIndex], currentIndex);
    }
  });

  await Promise.all(workers);
}

async function scanLanHost(ip) {
  const localEntry = getLocalIPv4Entry(ip);
  if (localEntry) {
    // 本机 IP 通常不会出现在本机 ARP 表里，直接从网卡信息补齐，避免扫描结果漏掉本机。
    const hostname = os.hostname() || "本机";
    return {
      hostname,
      type: "本机",
      ip: localEntry.address,
      mac: localEntry.mac,
      isNew: true,
      discoveredAt: new Date().toISOString(),
    };
  }

  await pingHost(ip);
  const mac = await getArpMac(ip);
  if (!mac) {
    return null;
  }

  const hostname = await reverseLookupHostname(ip);
  return {
    hostname: hostname || "未解析",
    type: guessLanDeviceType(hostname, mac, ip),
    ip,
    mac,
    isNew: true,
    discoveredAt: new Date().toISOString(),
  };
}

async function pingHost(ip) {
  const args = process.platform === "win32"
    ? ["-n", "1", "-w", "450", ip]
    : ["-c", "1", "-W", "1", ip];

  try {
    await execFileAsync("ping", args, 1200);
  } catch {
    // 有些设备禁 ICMP，但同网段 ARP 仍可能留下记录，后续继续查 ARP 表。
  }
}

async function pingHostReachable(ip) {
  const args = process.platform === "win32"
    ? ["-n", "1", "-w", "900", ip]
    : ["-c", "1", "-W", "1", ip];

  const startedAt = Date.now();
  try {
    const { stdout } = await execFileAsync("ping", args, 1600);
    return {
      reachable: true,
      // 某些系统语言下 ping 输出无法稳定解析 time= 字段，解析不到时用进程耗时兜底，保证日志仍有延迟参考。
      latencyMs: parsePingLatencyMs(stdout) ?? Math.max(1, Date.now() - startedAt),
    };
  } catch {
    return {
      reachable: false,
      latencyMs: null,
    };
  }
}

function parsePingLatencyMs(output) {
  const text = String(output || "");
  const patterns = [
    /(?:time|时间)[=<]\s*([0-9]+(?:[.,][0-9]+)?)\s*ms/i,
    /平均[^\d]*([0-9]+(?:[.,][0-9]+)?)\s*ms/i,
    /Average[^\d]*([0-9]+(?:[.,][0-9]+)?)\s*ms/i,
    /avg[\/=][^\d]*([0-9]+(?:[.,][0-9]+)?)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) {
      continue;
    }

    const value = Number(String(match[1]).replace(",", "."));
    if (Number.isFinite(value)) {
      return Math.max(0, Math.round(value * 10) / 10);
    }
  }

  return null;
}

function formatPingLatency(latencyMs) {
  if (latencyMs === null || latencyMs === undefined) {
    return "未知";
  }

  const value = Number(latencyMs);
  if (!Number.isFinite(value)) {
    return "未知";
  }

  return `${value} ms`;
}

async function getArpMac(ip) {
  try {
    const { stdout } = await execFileAsync("arp", ["-a", ip], 1200);
    const macMatch = stdout.match(/([0-9a-f]{2}[:-]){5}[0-9a-f]{2}/i);
    return macMatch ? macMatch[0].replaceAll("-", ":").toUpperCase() : "";
  } catch {
    return "";
  }
}

async function reverseLookupHostname(ip) {
  try {
    const names = await dns.reverse(ip);
    return names[0] || "";
  } catch {
    return "";
  }
}

function execFileAsync(command, args, timeout) {
  return new Promise((resolve, reject) => {
    execFile(command, args, { timeout, windowsHide: true, encoding: "buffer" }, (error, stdout, stderr) => {
      const result = {
        stdout: decodeCommandOutput(stdout),
        stderr: decodeCommandOutput(stderr),
      };

      if (error) {
        reject(Object.assign(error, result));
        return;
      }

      resolve(result);
    });
  });
}

function decodeCommandOutput(buffer) {
  if (!buffer) {
    return "";
  }

  // arp 输出里我们只解析 MAC 地址，ASCII 字符足够；避免在 Node 中使用不支持的 gbk 编码。
  return buffer.toString("utf8");
}

function guessLanDeviceType(hostname, mac, ip) {
  const text = `${hostname || ""} ${mac || ""} ${ip || ""}`.toLowerCase();
  if (/(printer|print|hp|canon|epson|brother|laserjet|deskjet)/.test(text)) {
    return "打印机";
  }
  if (/(camera|cam|ipc|hikvision|dahua|xmeye|yoosee)/.test(text)) {
    return "摄像头";
  }
  if (/(router|gateway|openwrt|tplink|tp-link|huawei|xiaomi|miwifi)/.test(text) || /\.1$/.test(ip)) {
    return "路由器";
  }
  if (/(laptop|notebook|macbook)/.test(text)) {
    return "笔记本";
  }
  if (/(desktop|pc-|workstation)/.test(text)) {
    return "电脑";
  }
  if (/(phone|iphone|android|ipad)/.test(text)) {
    return "移动设备";
  }
  return "未知设备";
}

function sortLanScanDevices(devices) {
  return [...devices].sort((left, right) => {
    const leftIp = ipv4ToNumber(left.ip) ?? 0;
    const rightIp = ipv4ToNumber(right.ip) ?? 0;
    return leftIp - rightIp;
  });
}

function getLocalIPv4() {
  const entries = getLocalIPv4Entries();
  return entries[0]?.address || "未找到";
}

function getLocalIPv4Entry(ip) {
  const targetIp = String(ip || "").trim();
  if (!targetIp) {
    return null;
  }

  return getLocalIPv4Entries().find((entry) => entry.address === targetIp) || null;
}

function getLocalIPv4Entries() {
  const interfaces = os.networkInterfaces();
  const localEntries = [];
  for (const interfaceEntries of Object.values(interfaces)) {
    for (const entry of interfaceEntries || []) {
      if (entry.family === "IPv4" && !entry.internal) {
        localEntries.push({
          address: entry.address,
          mac: normalizeMacAddress(entry.mac),
        });
      }
    }
  }
  return localEntries.sort(compareLocalIPv4Entries);
}

function compareLocalIPv4Entries(left, right) {
  return getLocalIPv4Priority(left.address) - getLocalIPv4Priority(right.address);
}

function getLocalIPv4Priority(address) {
  const value = String(address || "");
  if (value.startsWith("169.254.")) {
    // 169.254.x.x 是 Windows 在 DHCP 不可用时分配的链路本地地址，只在没有其它可用 IPv4 时兜底。
    return 30;
  }

  if (value.startsWith("10.") || value.startsWith("192.168.") || /^172\.(1[6-9]|2\d|3[0-1])\./.test(value)) {
    return 10;
  }

  return 20;
}

function normalizeMacAddress(mac) {
  const value = String(mac || "").trim();
  if (!value || value === "00:00:00:00:00:00") {
    return "";
  }

  return value.replaceAll("-", ":").toUpperCase();
}

function normalizeIpAddress(address) {
  const value = String(address || "").trim();
  if (!value) {
    return "";
  }

  // Node 的 TCP socket 在 IPv6 栈下常把 IPv4 显示成 ::ffff:192.168.x.x，这里转成更直观的 IPv4。
  if (value.startsWith("::ffff:")) {
    return value.slice("::ffff:".length);
  }

  return value;
}

function getAppIconPath() {
  // 打包图标统一使用 build-assets/app-icon.ico。
  // 之前窗口图标指向 app.ico，但 package.json 的 files 没有把 app.ico 打进 asar，
  // 导致打包后的窗口/任务栏图标可能继续显示 Electron 默认图标或旧缓存。
  return path.join(__dirname, "..", "build-assets", "app-icon.ico");
}

const mqttService = new MqttService();
let appTray = null;

function createTray() {
  const iconPath = getAppIconPath();
  appTray = new Tray(iconPath);

  const trayMenu = Menu.buildFromTemplate([
    {
      label: "设置主题色",
      click: () => {
        if (mqttService.mainWindow && !mqttService.mainWindow.isDestroyed()) {
          mqttService.mainWindow.show();
          mqttService.mainWindow.webContents.send("tray:theme-color");
        }
      },
    },
    {
      label: "关于",
      click: () => {
        if (mqttService.mainWindow && !mqttService.mainWindow.isDestroyed()) {
          mqttService.mainWindow.show();
          mqttService.mainWindow.webContents.send("tray:about");
        }
      },
    },
    { type: "separator" },
    {
      label: "退出",
      click: () => {
        app.quit();
      },
    },
  ]);

  appTray.setToolTip("TestMqtt");
  appTray.setContextMenu(trayMenu);

  appTray.on("click", () => {
    if (mqttService.mainWindow && !mqttService.mainWindow.isDestroyed()) {
      mqttService.mainWindow.show();
      mqttService.mainWindow.focus();
    }
  });
}

function getLoadingHtml() {
  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <style>
    * {
      box-sizing: border-box;
    }

    html,
    body {
      width: 100%;
      height: 100%;
      margin: 0;
      overflow: hidden;
      background:
        radial-gradient(circle at top left, rgba(240, 195, 126, 0.4), transparent 34%),
        radial-gradient(circle at 85% 15%, rgba(155, 96, 56, 0.24), transparent 30%),
        linear-gradient(180deg, #f8f2e8 0%, #f1e5d3 100%);
      color: #1e160f;
      font-family: "Bahnschrift", "Segoe UI", "Microsoft YaHei UI", sans-serif;
    }

    body {
      display: grid;
      place-items: center;
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      text-align: center;
    }

    .spinner {
      position: relative;
      width: 68px;
      height: 68px;
    }

    .spinner::before,
    .spinner::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 4px solid transparent;
      border-top-color: #a54b24;
      border-right-color: #7d2f12;
      animation: spin 0.9s linear infinite;
    }

    .spinner::after {
      inset: 10px;
      border-top-color: #256d48;
      border-right-color: #a54b24;
      animation-duration: 1.25s;
      animation-direction: reverse;
    }

    .title {
      margin: 6px 0 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: 0;
    }

    .subtitle {
      margin: 0;
      font-size: 13px;
      color: #75614f;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
  </style>
</head>
<body>
  <main class="loading">
    <div class="spinner" aria-hidden="true"></div>
    <p class="title">Test MQTT Client</p>
    <p class="subtitle">正在加载，请稍候...</p>
  </main>
</body>
</html>`;
}

function createLoadingWindow() {
  const loadingWindow = new BrowserWindow({
    width: 420,
    height: 260,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    frame: false,
    skipTaskbar: true,
    backgroundColor: "#f8f2e8",
    icon: getAppIconPath(),
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  loadingWindow.setMenuBarVisibility(false);
  loadingWindow.once("ready-to-show", () => {
    if (!loadingWindow.isDestroyed()) {
      loadingWindow.center();
      loadingWindow.show();
    }
  });

  loadingWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(getLoadingHtml())}`).catch((error) => {
    console.error("Failed to load loading window:", error);
  });

  return loadingWindow;
}

function createMainWindow() {
  let canCloseAfterServerStopped = false;
  const loadingWindow = createLoadingWindow();
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 1190,
    minWidth: 1180,
    minHeight: 1190,
    backgroundColor: "#f4efe7",
    icon: getAppIconPath(),
    show: false, // 先隐藏，等页面加载完成后显示
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mqttService.setMainWindow(mainWindow);
  mainWindow.setMenuBarVisibility(false);

  const htmlPath = path.resolve(__dirname, "..", "src", "index.html");

  const showMainWindow = () => {
    if (mainWindow.isDestroyed()) {
      return;
    }

    mainWindow.center();
    mainWindow.show();
    if (loadingWindow && !loadingWindow.isDestroyed()) {
      loadingWindow.close();
    }
  };

  const handleRendererReady = (event) => {
    if (event.sender !== mainWindow.webContents) {
      return;
    }

    ipcMain.removeListener("app:renderer-ready", handleRendererReady);
    showMainWindow();
  };

  // loading 是独立窗口，主窗口在 renderer 完成首屏初始化后再显示，避免启动时出现空白窗体。
  ipcMain.on("app:renderer-ready", handleRendererReady);

  mainWindow.loadFile(htmlPath).catch(error => {
    console.error("Failed to load HTML:", error);
  });

  mainWindow.on("close", async (event) => {
    ipcMain.removeListener("app:renderer-ready", handleRendererReady);

    if (canCloseAfterServerStopped) {
      return;
    }

    event.preventDefault();

    try {
      // 关闭窗体前先停止所有本地网络服务，避免窗口关了但端口和设备连接还残留。
      await mqttService.stopServer();
      await mqttService.stopTcpServer();
      await mqttService.disconnectTcpClient();
      await mqttService.stopUdpServer();
      await mqttService.closeUdpClient();
      await mqttService.stopHttpServer();
      await mqttService.disconnectWebSocket();
      await mqttService.stopWebSocketServer();
    } catch (error) {
      console.error("Failed to stop network services before window close:", error);
    } finally {
      canCloseAfterServerStopped = true;
      if (loadingWindow && !loadingWindow.isDestroyed()) {
        loadingWindow.close();
      }
      if (!mainWindow.isDestroyed()) {
        mainWindow.close();
      }
    }
  });

  // 根据环境控制调试工具
  if (!app.isPackaged) {
    // 开发环境：打开调试工具并设置窗口分离
    //mainWindow.webContents.openDevTools({ mode: 'detach' });
  }
}

function registerIpcHandlers() {
  ipcMain.handle("app:get-initial-state", async () => {
    return mqttService.getState();
  });

  ipcMain.handle("config:update", async (_event, partialConfig) => {
    return mqttService.updateConfig(partialConfig);
  });

  ipcMain.handle("mqtt:connect", async (_event, config) => {
    return mqttService.connect(config);
  });

  ipcMain.handle("mqtt:disconnect", async () => {
    return mqttService.disconnect();
  });

  ipcMain.handle("mqtt:start-server", async (_event, config) => {
    return mqttService.startServer(config);
  });

  ipcMain.handle("mqtt:stop-server", async () => {
    return mqttService.stopServer();
  });

  ipcMain.handle("mqtt:add-subscription", async (_event, topic) => {
    return mqttService.addSubscription(topic);
  });

  ipcMain.handle("mqtt:remove-subscription", async (_event, topic) => {
    return mqttService.removeSubscription(topic);
  });

  ipcMain.handle("mqtt:publish", async (_event, payload) => {
    return mqttService.publish(payload);
  });

  ipcMain.handle("tcp:connect-client", async (_event, payload) => {
    return mqttService.connectTcpClient(payload);
  });

  ipcMain.handle("tcp:disconnect-client", async () => {
    return mqttService.disconnectTcpClient();
  });

  ipcMain.handle("tcp:send-client", async (_event, payload) => {
    return mqttService.sendTcpClient(payload);
  });

  ipcMain.handle("tcp:start-server", async (_event, payload) => {
    return mqttService.startTcpServer(payload);
  });

  ipcMain.handle("tcp:stop-server", async () => {
    return mqttService.stopTcpServer();
  });

  ipcMain.handle("tcp:send-server", async (_event, payload) => {
    return mqttService.sendTcpServer(payload);
  });

  ipcMain.handle("udp:open-client", async (_event, payload) => {
    return mqttService.openUdpClient(payload);
  });

  ipcMain.handle("udp:close-client", async () => {
    return mqttService.closeUdpClient();
  });

  ipcMain.handle("udp:send-client", async (_event, payload) => {
    return mqttService.sendUdpClient(payload);
  });

  ipcMain.handle("udp:start-server", async (_event, payload) => {
    return mqttService.startUdpServer(payload);
  });

  ipcMain.handle("udp:stop-server", async () => {
    return mqttService.stopUdpServer();
  });

  ipcMain.handle("udp:send-server", async (_event, payload) => {
    return mqttService.sendUdpServer(payload);
  });

  ipcMain.handle("network:ping", async (_event, payload) => {
    return mqttService.pingNetworkTargets(payload);
  });

  ipcMain.handle("http:start-server", async (_event, payload) => {
    return mqttService.startHttpServer(payload);
  });

  ipcMain.handle("http:stop-server", async () => {
    return mqttService.stopHttpServer();
  });

  ipcMain.handle("websocket:connect", async (_event, payload) => {
    return mqttService.connectWebSocket(payload);
  });

  ipcMain.handle("websocket:disconnect", async () => {
    return mqttService.disconnectWebSocket();
  });

  ipcMain.handle("websocket:send", async (_event, payload) => {
    return mqttService.sendWebSocket(payload);
  });

  ipcMain.handle("websocket:start-server", async (_event, payload) => {
    return mqttService.startWebSocketServer(payload);
  });

  ipcMain.handle("websocket:stop-server", async () => {
    return mqttService.stopWebSocketServer();
  });

  ipcMain.handle("websocket:send-server", async (_event, payload) => {
    return mqttService.sendWebSocketServer(payload);
  });

  ipcMain.handle("favorites:save", async (_event, favorites) => {
    mqttService.favorites = favorites;
    await mqttService.saveFavorites();
    return mqttService.getState();
  });

  ipcMain.handle("lan-scan:start", async (_event, ipRange) => {
    return mqttService.scanLan(String(ipRange || "").trim());
  });

  ipcMain.handle("lan-scan:check-port", async (_event, ip, port) => {
    return mqttService.checkPortOpen(ip, port);
  });
}

app.whenReady().then(async () => {
  await mqttService.loadConfig();
  await mqttService.loadPublishHistory();
  await mqttService.loadLanScanHistory();
  await mqttService.loadFavorites();
  registerIpcHandlers();
  createMainWindow();
  createTray();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (appTray) {
    appTray.destroy();
    appTray = null;
  }
});
