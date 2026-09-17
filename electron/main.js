const { app, BrowserWindow, ipcMain, Menu, Tray, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const fsPromises = require("fs/promises");
const os = require("os");
const crypto = require("crypto");
const net = require("net");
const dgram = require("dgram");
const dns = require("dns").promises;
const { execFile } = require("child_process");
const http = require("http");
const https = require("https");
const ip2region = require("node-ip2region");
const sudo = require("sudo-prompt");
const { Aedes } = require("aedes");
const mqtt = require("mqtt");
const WebSocket = require("ws");

const DEFAULT_CONFIG = {
  server: "localhost",
  port: 1883,
  serverListenPort: 1883,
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
  broadcastListenPort: 9000,
  websocketUrl: "ws://localhost:8080",
  websocketServerListenPort: 8081,
  websocketMessageType: 1,
  networkSendType: 1,
  subscriptions: [],
};

const MAX_PUBLISH_HISTORY = 100;
const MAX_HTTP_HISTORY = 100;
const MAX_LAN_SCAN_HOSTS = 512;
const LAN_SCAN_CONCURRENCY = 48;
const NETWORK_BATCH_SEND_CONCURRENCY = 32;
const TCP_BATCH_CONNECT_TIMEOUT = 1800;
const LAN_PORT_SCAN_TIMEOUT = 300;
const LAN_SCAN_CACHE_FILE = "lanscanhistory.json";
// 局域网设备发现：探测超时与端口集。
// 445/139/135/3389/22/23/80/443/8080/8443/9100/554 覆盖 Windows 主机、路由器、打印机、摄像头等最常见设备；
// 其中 445/139/135/22/3389 命中即可确认"这是一台电脑或服务器"，即使对方禁用了 ICMP。
const LAN_ICMP_TIMEOUT_MS = 700;
const LAN_TCP_PROBE_TIMEOUT = 400;
const LAN_NAME_RESOLVE_TIMEOUT = 900;
const LAN_SCAN_CONCURRENCY_MAX = 96;
const LAN_DEVICE_PROBE_PORTS = [445, 139, 135, 3389, 22, 23, 80, 443, 8080, 8443, 9100, 554];
const LAN_SCAN_STAGE_LABEL = {
  probing: "探测中",
  resolving: "解析名称中",
  done: "已完成",
};
const PROCESS_COMMAND_CACHE_MS = 60 * 1000;
const MQTT_SERVER_ADMIN_USERNAME = "aopadmin";
const MQTT_SERVER_ADMIN_PASSWORD = "aopadmin123";
const MQTT_SERVER_DEVICE_USERNAME = "Signature|aopDevice";
const MQTT_SERVER_DEVICE_PASSWORD_KEY = "obu8k6togwsfcwpsbemvfznx3cmnqjti";

let processCommandMapCache = null;
let processCommandMapCacheAt = 0;
let processCommandMapPromise = null;

class MqttService {
  // 初始化所有网络连接状态、缓存数据和窗口引用。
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
    this.broadcastListener = null;
    this.isBroadcastListenerRunning = false;
    this.webSocketClient = null;
    this.webSocketConnected = false;
    this.isWebSocketManualDisconnect = false;
    this.webSocketServer = null;
    this.webSocketServerClients = new Map();
    this.isWebSocketServerRunning = false;
    this.config = { ...DEFAULT_CONFIG };
    this.publishHistory = [];
    this.httpHistory = [];
    this.favorites = [];
    this.lanScanState = {
      ipRange: "",
      devices: [],
      scannedAt: "",
      total: 0,
      completed: 0,
      percent: 0,
      gatewayMac: "",
      probeOptions: {
        enableIcmp: true,
        enableTcp: true,
        resolveName: true,
      },
    };
    this.mainWindow = null;
    this.isManualDisconnect = false;
    this.activeLanScan = null;
    // 停止扫描时置位，探测循环在每次任务开始前检查，避免把 254 个地址全部跑完才响应按钮。
    this.lanScanAbortRequested = false;
  }

  // 绑定主窗口引用，后续通过它向渲染进程推送状态和日志。
  setMainWindow(mainWindow) {
    this.mainWindow = mainWindow;
  }

  // 从本地配置文件读取连接参数，缺失或失败时回退到默认配置。
  async loadConfig() {
    try {
      const content = await fsPromises.readFile(this.getConfigPath(), "utf8");
      const parsed = JSON.parse(content);
      // 旧版本保存过可编辑的服务端账号密码；固定认证启用后不再加载这些废弃字段。
      const currentConfig = { ...parsed };
      const hasLegacyServerAuth = Object.hasOwn(currentConfig, "serverUsername")
        || Object.hasOwn(currentConfig, "serverPassword");
      delete currentConfig.serverUsername;
      delete currentConfig.serverPassword;
      this.config = {
        ...DEFAULT_CONFIG,
        ...currentConfig,
        username: String(currentConfig.username ?? "").trim(),
        password: String(currentConfig.password ?? ""),
        subscriptions: Array.isArray(currentConfig.subscriptions) ? currentConfig.subscriptions : [],
      };
      if (hasLegacyServerAuth) {
        await this.saveConfig();
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        this.pushSystemLog(`加载配置失败: ${error.message}`);
      }
      this.config = { ...DEFAULT_CONFIG };
    }
  }

  // 将当前配置持久化到启动目录，方便下次打开自动恢复。
  async saveConfig() {
    const payload = JSON.stringify(this.config, null, 2);
    await fsPromises.writeFile(this.getConfigPath(), payload, "utf8");
  }

  // 读取 MQTT 历史发布记录，并统一清洗成当前版本的数据结构。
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

  // 读取 HTTP 请求历史，供 HTTP 工具重启后继续复用。
  async loadHttpHistory() {
    try {
      const content = await fsPromises.readFile(this.getHttpHistoryPath(), "utf8");
      this.httpHistory = this.normalizeHttpHistory(JSON.parse(content));
    } catch (error) {
      if (error.code !== "ENOENT") {
        this.pushSystemLog(`加载 HTTP 历史失败: ${error.message}`);
      }
      this.httpHistory = [];
    }
  }

  // 读取上次局域网扫描结果，用于界面展示和新设备标记。
  async loadLanScanHistory() {
    let devices = [];
    let ipRange = "";
    let scannedAt = "";
    let gatewayMac = "";
    try {
      const content = await fsPromises.readFile(this.getLanScanHistoryPath(), "utf8");
      const parsed = JSON.parse(content);
      ipRange = String(parsed.ipRange || "");
      scannedAt = String(parsed.scannedAt || "");
      gatewayMac = String(parsed.gatewayMac || "");
      devices = normalizeLanScanDevices(parsed.devices);
    } catch (error) {
      if (error.code !== "ENOENT") {
        this.pushSystemLog(`加载局域网扫描结果失败: ${error.message}`);
      }
    }

    // 历史结果只恢复设备列表本身，扫描进度和"扫描中"状态必须复位，否则界面会停在一次不存在的扫描里。
    this.lanScanState = {
      ...this.lanScanState,
      ipRange,
      scannedAt,
      gatewayMac,
      devices,
      total: devices.length,
      completed: devices.length,
      percent: devices.length ? 100 : 0,
    };
  }

  // 保存最近的 MQTT 发布历史，避免历史文件无限增长。
  async savePublishHistory() {
    const payload = JSON.stringify(this.publishHistory.slice(0, MAX_PUBLISH_HISTORY), null, 2);
    await fsPromises.writeFile(this.getPublishHistoryPath(), payload, "utf8");
  }

  async saveHttpHistory(history = this.httpHistory) {
    this.httpHistory = this.normalizeHttpHistory(history);
    await fsPromises.writeFile(this.getHttpHistoryPath(), JSON.stringify(this.httpHistory, null, 2), "utf8");
    return [...this.httpHistory];
  }

  // 保存局域网扫描缓存，供下次启动后继续展示。
  async saveLanScanHistory() {
    const payload = JSON.stringify(this.lanScanState, null, 2);
    await fsPromises.writeFile(this.getLanScanHistoryPath(), payload, "utf8");
  }

  // 读取用户收藏的消息模板和网络调试记录。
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

  // 保存收藏列表，供 MQTT/TCP/UDP/WebSocket 工具复用。
  async saveFavorites() {
    const payload = JSON.stringify(this.favorites, null, 2);
    await fsPromises.writeFile(this.getFavoritesPath(), payload, "utf8");
  }

  // 规范化历史发布记录，过滤无效项并限制最大数量。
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

  normalizeHttpHistory(history) {
    if (!Array.isArray(history)) {
      return [];
    }

    return history
      .filter((item) => item && typeof item === "object" && item.url)
      .map((item) => ({
        id: String(item.id || `${item.time || Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
        time: item.time || new Date().toISOString(),
        method: String(item.method || "GET").toUpperCase(),
        url: String(item.url || ""),
        params: normalizePlainRecord(item.params),
        headers: normalizePlainRecord(item.headers),
        body: String(item.body ?? ""),
        statusCode: Number(item.statusCode) || 0,
        statusMessage: String(item.statusMessage || ""),
      }))
      .slice(0, MAX_HTTP_HISTORY);
  }

  // 合并并校验局部配置更新，然后持久化并通知前端刷新。
  async updateConfig(partialConfig) {
    // 忽略旧前端可能仍提交的服务端账号密码，防止废弃字段重新写回配置文件。
    const currentPartialConfig = { ...(partialConfig || {}) };
    delete currentPartialConfig.serverUsername;
    delete currentPartialConfig.serverPassword;
    this.config = {
      ...this.config,
      ...currentPartialConfig,
      port: Number(currentPartialConfig.port ?? this.config.port) || 1883,
      serverListenPort: Number(currentPartialConfig.serverListenPort ?? this.config.serverListenPort) || 1883,
      tcpClientPort: Number(currentPartialConfig.tcpClientPort ?? this.config.tcpClientPort) || 9000,
      tcpClientTargetMode: normalizeNetworkTargetMode(currentPartialConfig.tcpClientTargetMode ?? this.config.tcpClientTargetMode),
      tcpClientIpRange: String(currentPartialConfig.tcpClientIpRange ?? this.config.tcpClientIpRange ?? "").trim(),
      tcpServerListenPort: Number(currentPartialConfig.tcpServerListenPort ?? this.config.tcpServerListenPort) || 9000,
      udpClientPort: Number(currentPartialConfig.udpClientPort ?? this.config.udpClientPort) || 9000,
      udpClientTargetMode: normalizeNetworkTargetMode(currentPartialConfig.udpClientTargetMode ?? this.config.udpClientTargetMode),
      udpClientIpRange: String(currentPartialConfig.udpClientIpRange ?? this.config.udpClientIpRange ?? "").trim(),
      udpClientLocalPort: Number(currentPartialConfig.udpClientLocalPort ?? this.config.udpClientLocalPort) || 0,
      udpServerListenPort: Number(currentPartialConfig.udpServerListenPort ?? this.config.udpServerListenPort) || 9000,
      broadcastListenPort: Number(currentPartialConfig.broadcastListenPort ?? this.config.broadcastListenPort) || 9000,
      websocketUrl: String(currentPartialConfig.websocketUrl ?? this.config.websocketUrl ?? "").trim(),
      websocketServerListenPort: Number(currentPartialConfig.websocketServerListenPort ?? this.config.websocketServerListenPort) || 8081,
      websocketMessageType: normalizeMessageType(currentPartialConfig.websocketMessageType ?? this.config.websocketMessageType, 1),
      networkSendType: Number(currentPartialConfig.networkSendType ?? this.config.networkSendType) || 1,
      clientId: String(currentPartialConfig.clientId ?? this.config.clientId ?? "").trim(),
      subscriptions: Array.isArray(currentPartialConfig.subscriptions)
        ? [...new Set(currentPartialConfig.subscriptions.filter(Boolean))]
        : this.config.subscriptions,
    };
    await this.saveConfig();
    this.emitState();
    return this.getState();
  }

  // 计算配置文件路径，兼容开发环境、安装版和 portable 版本。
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

  // 获取 MQTT 发布历史文件路径。
  getPublishHistoryPath() {
    return path.join(path.dirname(this.getConfigPath()), "mqttpublishhistory.json");
  }

  getHttpHistoryPath() {
    return path.join(path.dirname(this.getConfigPath()), "httprequesthistory.json");
  }

  // 获取局域网扫描历史文件路径。
  getLanScanHistoryPath() {
    return path.join(path.dirname(this.getConfigPath()), LAN_SCAN_CACHE_FILE);
  }

  // 获取收藏文件路径。
  getFavoritesPath() {
    return path.join(path.dirname(this.getConfigPath()), "mqttfavorites.json");
  }

  // 汇总当前完整应用状态，作为前端渲染的单一状态快照。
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
      isBroadcastListenerRunning: this.isBroadcastListenerRunning,
      isMqttServerAuthEnabled: this.isMqttServerAuthEnabled(),
      webSocketConnected: this.webSocketConnected,
      isWebSocketServerRunning: this.isWebSocketServerRunning,
      webSocketServerClientCount: this.webSocketServerClients.size,
      webSocketServerClients: this.getWebSocketServerClientSnapshots(),
      publishHistory: [...this.publishHistory],
      httpHistory: [...this.httpHistory],
      favorites: [...this.favorites],
      lanScan: {
        ...this.lanScanState,
        devices: [...this.lanScanState.devices],
      },
      localIp: getLocalIPv4(),
      localIps: getLocalIPv4Entries(),
      configPath: this.getConfigPath(),
    };
  }

  // 生成 MQTT 服务端客户端快照列表，并按客户端 ID 排序。
  getServerClientSnapshots() {
    return [...this.serverClients.values()]
      .map((item) => ({
        ...item,
        durationSeconds: Math.max(0, Math.floor((Date.now() - item.connectedAtMs) / 1000)),
      }))
      .sort((left, right) => left.id.localeCompare(right.id, "zh-CN"));
  }

  // 生成 TCP 服务端客户端快照列表，并补充连接时长。
  getTcpServerClientSnapshots() {
    return [...this.tcpServerClients.values()]
      .map((item) => ({
        ...item,
        durationSeconds: Math.max(0, Math.floor((Date.now() - item.connectedAtMs) / 1000)),
      }))
      .sort((left, right) => left.id.localeCompare(right.id, "zh-CN"));
  }

  // 生成 WebSocket 服务端客户端快照列表，并补充连接时长。
  getWebSocketServerClientSnapshots() {
    return [...this.webSocketServerClients.values()]
      .map((item) => ({
        ...item,
        durationSeconds: Math.max(0, Math.floor((Date.now() - item.connectedAtMs) / 1000)),
      }))
      .sort((left, right) => left.id.localeCompare(right.id, "zh-CN"));
  }

  // 从 Aedes 客户端对象中提取可展示的 MQTT 客户端连接信息。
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

  // 刷新指定 MQTT 客户端的订阅信息，同时保留原始连接时间。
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

  // 向渲染进程广播最新状态。
  emitState() {
    this.sendToRenderer("mqtt:state", this.getState());
  }

  // 服务端认证规则与 MyMqServer.cs 保持一致，始终拒绝匿名连接。
  isMqttServerAuthEnabled() {
    return true;
  }

  // 安全地向渲染进程发送 IPC 消息，窗口不存在时直接忽略。
  sendToRenderer(channel, payload) {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) {
      return;
    }
    this.mainWindow.webContents.send(channel, payload);
  }

  // 以统一日志格式推送系统日志。
  pushSystemLog(message) {
    this.pushLog({
      topic: "系统",
      message,
      isSent: false,
      clientId: "系统",
      clientIp: "系统",
    });
  }

  // 推送一条协议日志到前端，并返回标准化后的日志对象。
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

  // 将已发送的 MQTT 消息加入历史记录，保存失败只记录日志。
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

  // 作为 MQTT 客户端连接远端 Broker，并在连接后恢复订阅。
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

  // 主动断开 MQTT 客户端连接，并同步前端状态。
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

  // 连接成功后批量订阅配置中保存的全部主题。
  async subscribeAll() {
    const tasks = this.config.subscriptions.map((topic) => this.subscribeTopic(topic, false));
    await Promise.all(tasks);
  }

  // 添加订阅主题，已连接时立即向 Broker 发起订阅。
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

  // 移除订阅主题，已连接时同步向 Broker 取消订阅。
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

  // 执行单个 MQTT 主题订阅，按需输出订阅成功日志。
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

  // 发布 MQTT 消息，支持文本、Base64 和十六进制等载荷格式。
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

  // 启动本地 MQTT Broker，并维护接入客户端、订阅和发布日志。
  async startServer(serverConfig) {
    const listenPort = Number(serverConfig?.serverListenPort ?? this.config.serverListenPort) || 1883;
    await this.updateConfig({
      serverListenPort: listenPort,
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
      const clientId = String(client?.id || "");
      const actualUsername = bufferToUtf8(username);
      const actualPassword = bufferToUtf8(password);

      // 面板服务使用固定管理账号，与原 C# 服务端的快捷认证规则保持一致。
      if (
        actualUsername === MQTT_SERVER_ADMIN_USERNAME
        && actualPassword === MQTT_SERVER_ADMIN_PASSWORD
      ) {
        callback(null, true);
        return;
      }

      if (actualUsername !== MQTT_SERVER_DEVICE_USERNAME) {
        this.pushSystemLog(`[服务端] 认证失败，用户名不正确: ${clientId || "unknown"}`);
        callback(null, false);
        return;
      }

      if (!actualPassword) {
        this.pushSystemLog(`[服务端] 认证失败，未提供密码: ${clientId || "unknown"}`);
        callback(null, false);
        return;
      }

      if (!clientId) {
        this.pushSystemLog("[服务端] 认证失败，未提供客户端 ID");
        callback(null, false);
        return;
      }

      const expectedPassword = createMqttDevicePassword(clientId);
      const isAuthorized = timingSafeStringEqual(actualPassword, expectedPassword);
      this.pushSystemLog(
        isAuthorized
          ? `[服务端] 设备认证成功: ${clientId}`
          : `[服务端] 认证失败，动态密码不匹配: ${clientId}`
      );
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
    this.pushSystemLog(`[服务端] 已启动，监听端口: ${listenPort}，已启用固定账号和设备动态密码认证`);
    return this.getState();
  }

  // 停止本地 MQTT Broker，并主动销毁现有 socket 防止端口残留。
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

  // 建立 TCP 客户端长连接，并监听服务端返回数据。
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

  // 主动关闭 TCP 客户端连接。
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

  // 通过 TCP 客户端发送数据；填写 IP 段时使用短连接批量发送。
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

  // 启动 TCP 服务端，记录客户端连接并接收上行数据。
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

  // 停止 TCP 服务端，并销毁所有已接入客户端连接。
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

  // 通过 TCP 服务端向指定客户端或全部客户端发送数据。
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

  // 打开 UDP 客户端 socket，可指定本地端口用于收发数据。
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

  // 关闭 UDP 客户端 socket。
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

  // 通过 UDP 客户端发送数据，支持单地址和 IP 段批量投递。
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

  // 发送 UDP 广播。广播必须显式开启 SO_BROADCAST，不能直接复用普通单播发送逻辑。
  async sendBroadcast(payload) {
    const host = String(payload?.host || "255.255.255.255").trim();
    const port = Number(payload?.port);
    if (!host) {
      throw new Error("请输入广播地址");
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("广播端口必须是 1-65535");
    }

    const messageType = Number(payload?.messageType) || 0;
    const content = String(payload?.message ?? "");
    const buffer = convertToPayload(content, messageType);
    const socket = dgram.createSocket("udp4");

    try {
      await bindUdpSocket(socket, 0);
      socket.setBroadcast(true);
      await sendUdpMessage(socket, buffer, port, host);
      this.pushLog({
        topic: "UDP 广播",
        message: content,
        isSent: true,
        messageType,
        clientId: `${host}:${port}`,
        clientIp: getLocalIPv4(),
      });
      return { sent: 1, total: 1, failed: 0, host, port };
    } finally {
      await closeUdpSocket(socket);
    }
  }

  // 独立监听 UDP 广播端口，不能复用发送广播时的临时 socket，否则发送完成后监听也会立即失效。
  async startBroadcastListener(config) {
    const listenPort = Number(config?.port ?? this.config.broadcastListenPort) || 9000;
    if (!Number.isInteger(listenPort) || listenPort < 1 || listenPort > 65535) {
      throw new Error("广播监听端口必须是 1-65535");
    }

    if (this.isBroadcastListenerRunning) {
      if (Number(this.config.broadcastListenPort) === listenPort) {
        return this.getState();
      }
      await this.stopBroadcastListener();
    }

    await this.updateConfig({ broadcastListenPort: listenPort });
    const socket = dgram.createSocket("udp4");
    this.broadcastListener = socket;
    this.isBroadcastListenerRunning = false;

    socket.on("message", (message, rinfo) => {
      this.pushLog({
        topic: "UDP 广播监听",
        message: formatReceivedBroadcastPayload(message),
        isSent: false,
        clientId: `${rinfo.address}:${rinfo.port}`,
        clientIp: normalizeIpAddress(rinfo.address),
      });
    });

    socket.on("error", (error) => {
      this.pushSystemLog(`[UDP 广播监听] 运行异常: ${error.message}`);
    });

    socket.on("close", () => {
      if (this.broadcastListener === socket) {
        this.broadcastListener = null;
      }
      this.isBroadcastListenerRunning = false;
      this.emitState();
    });

    try {
      await bindUdpSocket(socket, listenPort);
    } catch (error) {
      await closeUdpSocket(socket);
      throw new Error(`广播监听启动失败：${error.message}`);
    }

    this.isBroadcastListenerRunning = true;
    this.emitState();
    this.pushSystemLog(`[UDP 广播监听] 已启动，监听端口: ${listenPort}`);
    return this.getState();
  }

  // 停止广播监听并释放端口，避免下次启动时出现地址占用。
  async stopBroadcastListener() {
    const socket = this.broadcastListener;
    this.broadcastListener = null;
    this.isBroadcastListenerRunning = false;
    this.emitState();

    if (socket) {
      await closeUdpSocket(socket);
      this.pushSystemLog("[UDP 广播监听] 已停止");
    }

    return this.getState();
  }

  // 在主进程发起 HTTP 请求，绕过渲染进程 file:// 页面可能遇到的跨域限制。
  async sendHttpRequest(payload) {
    const rawUrl = String(payload?.url || "").trim();
    const method = String(payload?.method || "GET").toUpperCase();
    const timeoutMs = Math.min(Math.max(Number(payload?.timeout) || 15000, 1000), 120000);
    if (!rawUrl) {
      throw new Error("请输入请求 URL");
    }
    if (!/^https?:\/\//i.test(rawUrl)) {
      throw new Error("URL 必须以 http:// 或 https:// 开头");
    }

    let parsedUrl;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      throw new Error("URL 格式不正确");
    }

    const headers = payload?.headers && typeof payload.headers === "object"
      ? Object.fromEntries(Object.entries(payload.headers).map(([key, value]) => [String(key), String(value)]))
      : {};
    const body = String(payload?.body ?? "");
    const requestBody = ["GET", "HEAD"].includes(method) ? "" : body;
    if (requestBody && !Object.keys(headers).some((key) => key.toLowerCase() === "content-length")) {
      headers["Content-Length"] = Buffer.byteLength(requestBody);
    }

    const transport = parsedUrl.protocol === "https:" ? https : http;
    const startedAt = Date.now();

    return new Promise((resolve, reject) => {
      const request = transport.request(parsedUrl, {
        method,
        headers,
        timeout: timeoutMs,
      }, (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          resolve({
            statusCode: response.statusCode || 0,
            statusMessage: response.statusMessage || "",
            headers: response.headers,
            body: Buffer.concat(chunks).toString("utf8"),
            durationMs: Date.now() - startedAt,
          });
        });
      });

      request.on("timeout", () => {
        request.destroy(new Error(`请求超时（>${timeoutMs}ms）`));
      });
      request.on("error", reject);
      if (requestBody) {
        request.write(requestBody);
      }
      request.end();
    });
  }

  // 启动 UDP 服务端并监听指定端口的数据包。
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

  // 停止 UDP 服务端并释放监听端口。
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

  // 通过 UDP 服务端 socket 向指定目标地址发送数据。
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

  // 对单个主机或 IP 段执行 Ping 检测，并把结果写入网络日志。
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

  // 推送 WebSocket 客户端系统日志。
  pushWebSocketLog(message) {
    this.pushLog({
      topic: "WebSocket 系统",
      message,
      isSent: false,
      clientId: "系统",
      clientIp: "本机",
    });
  }

  // 推送 WebSocket 服务端系统日志。
  pushWebSocketServerLog(message) {
    this.pushLog({
      topic: "WebSocket 服务端系统",
      message,
      isSent: false,
      clientId: "系统",
      clientIp: "本机",
    });
  }

  // 作为 WebSocket 客户端连接远端 ws/wss 服务。
  async connectWebSocket(payload) {
    if (this.webSocketClient || this.webSocketConnected) {
      await this.disconnectWebSocket();
    }

    const url = String(payload?.url ?? this.config.websocketUrl ?? "").trim();
    validateWebSocketUrl(url);
    const messageType = normalizeMessageType(payload?.messageType ?? this.config.websocketMessageType, 1);

    await this.updateConfig({
      websocketUrl: url,
      websocketMessageType: messageType,
    });

    const socket = new WebSocket(url, {
      handshakeTimeout: 5000,
    });
    this.webSocketClient = socket;
    this.webSocketConnected = false;
    this.isWebSocketManualDisconnect = false;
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
      const reasonTextValue = reason?.length ? reason.toString("utf8") : "";
      const isNormalClientDisconnect = code === 1000 && reasonTextValue === "client disconnect";
      const shouldSuppressCloseLog = this.isWebSocketManualDisconnect || isNormalClientDisconnect;
      if (this.webSocketClient === socket) {
        this.webSocketClient = null;
      }
      this.webSocketConnected = false;
      this.isWebSocketManualDisconnect = false;
      this.emitState();

      if (wasConnected && !shouldSuppressCloseLog) {
        const reasonText = reasonTextValue ? `，原因：${reasonTextValue}` : "";
        this.pushWebSocketLog(`已断开，代码：${code}${reasonText}`);
      }
    });

    return this.getState();
  }

  // 主动断开 WebSocket 客户端连接。
  async disconnectWebSocket() {
    const socket = this.webSocketClient;
    this.webSocketClient = null;
    this.webSocketConnected = false;
    this.isWebSocketManualDisconnect = true;
    this.emitState();

    if (!socket) {
      this.isWebSocketManualDisconnect = false;
      return this.getState();
    }

    await closeWebSocket(socket);
    this.pushWebSocketLog("已主动断开");
    return this.getState();
  }

  // 通过 WebSocket 客户端发送消息。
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

  // 启动本地 WebSocket 服务端，并维护接入客户端列表。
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

  // 停止 WebSocket 服务端并关闭所有客户端连接。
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

  // 通过 WebSocket 服务端向指定客户端或全部客户端发送消息。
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

  // 检测指定 IP 的端口是否开放，用于局域网端口扫描。
  async checkPortOpen(ip, port, protocol = "tcp") {
    const normalizedProtocol = normalizeLanPortProtocol(protocol);
    if (normalizedProtocol === "UDP") {
      return checkUdpPortOpen(ip, port);
    }

    return checkTcpPortOpen(ip, port);
  }

  // 扫描指定 IP 段的局域网设备，并推送进度和最终结果。
  async scanLan(ipRange, options = {}) {
    if (this.activeLanScan) {
      throw new Error("局域网扫描正在进行中");
    }

    const targets = expandIpRange(ipRange);
    const probeOptions = normalizeLanProbeOptions(options);
    const scanId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    let completed = 0;
    const devices = [];
    // 设备身份键：优先 MAC，取不到 MAC 的跨网段设备退化为 IP，避免"换 IP 就被判成新设备"。
    const deviceKey = (device) => (device.mac ? `mac:${device.mac}` : `ip:${device.ip}`);
    const previousDeviceKeys = new Set(this.lanScanState.devices.flatMap((device) => [
      device.mac ? `mac:${device.mac}` : "",
      device.ip ? `ip:${device.ip}` : "",
    ].filter(Boolean)));

    let gatewayMac = "";
    const refreshGatewayMac = async () => {
      if (gatewayMac) {
        return gatewayMac;
      }
      const gatewayIp = getDefaultGatewayIp();
      if (!gatewayIp) {
        return "";
      }
      gatewayMac = (await readArpTable()).get(gatewayIp) || "";
      return gatewayMac;
    };

    // ARP 表按时间窗口批量重读：探测动作本身会写入 ARP 缓存，重读才能拿到新出现的设备。
    let arpTablePromise = null;
    let arpTableReadAt = 0;
    const readArpTableCached = () => {
      const now = Date.now();
      if (!arpTablePromise || now - arpTableReadAt > 1200) {
        arpTableReadAt = now;
        arpTablePromise = readArpTable();
      }
      return arpTablePromise;
    };

    // 同一个 IP 可能被推送两次（第二次补上 MAC），用索引原地更新而不是产生重复卡片。
    const deviceIndex = new Map();
    const pushDevice = (device) => {
      const key = deviceKey(device);
      const existingIndex = deviceIndex.get(key);
      if (existingIndex === undefined) {
        deviceIndex.set(key, devices.length);
        devices.push(device);
        return true;
      }

      devices[existingIndex] = { ...devices[existingIndex], ...device };
      return false;
    };

    // 设备结果统一经过规范化，保证推给前端的字段总是完整的。
    const emitProgress = (isScanning) => {
      const sortedDevices = normalizeLanScanDevices(sortLanScanDevices(devices));
      this.sendToRenderer("lan-scan:progress", {
        scanId,
        ipRange,
        total: targets.length,
        completed,
        percent: targets.length ? Math.round((completed / targets.length) * 100) : 0,
        devices: sortedDevices,
        isScanning,
        stage: isScanning ? "probing" : "done",
        gatewayMac,
        probeOptions,
      });
      return sortedDevices;
    };

    this.activeLanScan = scanId;
    this.lanScanAbortRequested = false;
    emitProgress(true);

    try {
      const concurrency = Math.min(
        LAN_SCAN_CONCURRENCY_MAX,
        Math.max(LAN_SCAN_CONCURRENCY, Number(options.concurrency) || LAN_SCAN_CONCURRENCY)
      );

      await runConcurrent(targets, concurrency, async (ip) => {
        if (this.lanScanAbortRequested || this.activeLanScan !== scanId) {
          return;
        }

        let device = null;
        try {
          device = await probeLanHost(ip, probeOptions, await readArpTableCached(), options.ports);
        } catch (error) {
          // 单个地址探测失败不能中断整轮扫描，否则一台异常设备会让后面的地址全部漏掉。
          console.error(`探测 ${ip} 失败:`, error?.message || error);
        }

        completed += 1;
        let hasNewDevice = false;
        if (device) {
          // ARP 表通常比端口探测慢一拍，这里再确认一次，尽量让卡片一出现就带 MAC。
          if (!device.mac) {
            const lateMac = (await readArpTableCached()).get(ip);
            if (lateMac) {
              device = {
                ...device,
                mac: lateMac,
                vendor: lookupMacVendor(lateMac),
                macSource: "arp",
                sources: [...new Set([...device.sources, "arp"])],
                type: guessLanDeviceType(device.hostname, lateMac, ip, lookupMacVendor(lateMac), device.openPorts),
              };
            } else {
              await refreshGatewayMac();
            }
          }

          hasNewDevice = pushDevice({
            ...device,
            isNew: !previousDeviceKeys.has(deviceKey(device)) && !previousDeviceKeys.has(`ip:${device.ip}`),
            discoveredAt: new Date().toISOString(),
            openPorts: normalizeLanOpenPortEntries(device.openPorts),
            portStatus: "",
            scanPort: "",
          });
        }

        // 发现新设备时立即推送，卡片能边扫边出现；纯进度更新按 8 个地址节流，避免 IPC 刷屏。
        if (hasNewDevice || completed === targets.length || completed % 8 === 0) {
          emitProgress(completed < targets.length);
        }
      });

      const aborted = this.lanScanAbortRequested;
      const sortedDevices = normalizeLanScanDevices(sortLanScanDevices(devices));
      this.lanScanState = {
        ...this.lanScanState,
        ipRange,
        scannedAt: new Date().toISOString(),
        devices: sortedDevices,
        total: targets.length,
        completed,
        percent: targets.length ? Math.round((completed / targets.length) * 100) : 0,
        gatewayMac,
        probeOptions,
      };
      await this.saveLanScanHistory();

      const payload = {
        ...this.lanScanState,
        isScanning: false,
        aborted,
        stage: "done",
      };
      this.sendToRenderer("lan-scan:done", payload);
      this.emitState();
      return payload;
    } finally {
      this.activeLanScan = null;
      this.lanScanAbortRequested = false;
    }
  }

  // 停止正在进行的局域网扫描：探测循环会在下一个地址开始前退出。
  stopLanScan() {
    if (!this.activeLanScan) {
      return { ok: false, message: "当前没有正在进行的扫描" };
    }

    this.lanScanAbortRequested = true;
    // 立刻把"扫描已停止"推给前端，避免用户在等待剩余探测任务结束时以为按钮没生效。
    const currentState = this.getState();
    this.sendToRenderer("lan-scan:progress", {
      ...currentState.lanScan,
      isScanning: false,
      stage: "done",
    });
    return { ok: true };
  }

  // 对单台设备重新探测一次，用于设备列表上的"重测"按钮。
  async pingLanHost(ip) {
    const targetIp = String(ip || "").trim();
    if (!targetIp) {
      throw new Error("缺少需要探测的 IP 地址");
    }

    const device = await probeLanHost(targetIp, this.lanScanState.probeOptions, await readArpTable());
    const existingIndex = this.lanScanState.devices.findIndex((item) => item.ip === targetIp);
    const existing = existingIndex >= 0 ? this.lanScanState.devices[existingIndex] : null;

    if (!device) {
      if (existingIndex >= 0) {
        // 探测失败时标记为离线并保留历史信息，让用户看到"这台设备掉线了"而不是凭空消失。
        this.lanScanState.devices[existingIndex] = {
          ...existing,
          online: false,
          latencyMs: null,
          sources: [],
          lastSeen: existing.lastSeen || existing.discoveredAt || "",
        };
      }
      this.emitState();
      return { ok: true, online: false, device: existing || null };
    }

    const merged = normalizeLanScanDevices([{
      ...(existing || {}),
      ...device,
      // 指定端口扫描结果属于用户数据，重测时不覆盖。
      openPorts: existing?.openPorts || device.openPorts,
      portStatus: existing?.portStatus || "",
      scanPort: existing?.scanPort || "",
      discoveredAt: existing?.discoveredAt || new Date().toISOString(),
      isNew: existing?.isNew ?? false,
      lastSeen: new Date().toISOString(),
    }])[0];

    if (!merged) {
      // 规范化后为空说明探测结果缺少 IP，属于异常情况，直接返回探测结果不写状态。
      return { ok: true, online: Boolean(device.online), device: null };
    }

    if (existingIndex >= 0) {
      this.lanScanState.devices[existingIndex] = merged;
    } else {
      this.lanScanState.devices = normalizeLanScanDevices([...this.lanScanState.devices, merged]);
    }

    if (!merged.mac) {
      const gatewayIp = getDefaultGatewayIp();
      const defaultGatewayMac = gatewayIp ? (await readArpTable()).get(gatewayIp) || "" : "";
      this.lanScanState.gatewayMac = this.lanScanState.gatewayMac || defaultGatewayMac;
    }

    await this.saveLanScanHistory();
    this.emitState();
    return { ok: true, online: merged.online, device: merged };
  }
}

// 按消息类型把前端输入转换为 Buffer，统一供 MQTT/TCP/UDP/WebSocket 使用。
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

// 校验 WebSocket 地址格式，确保只接受 ws:// 或 wss://。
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

// 从 WebSocket URL 中提取主机信息，日志展示失败时返回兜底值。
function getWebSocketHost(url) {
  try {
    return new URL(url).host || "未知";
  } catch {
    return "未知";
  }
}

// 根据 WebSocket 请求连接信息生成服务端客户端 ID。
function createWebSocketServerClientId(request) {
  const address = normalizeIpAddress(request?.socket?.remoteAddress || "");
  const port = request?.socket?.remotePort || "";
  return `${address || "unknown"}:${port || "0"}`;
}

// 将 ws 库可能返回的多种消息类型统一转换为 Buffer。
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

function normalizePlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, itemValue]) => [String(key), String(itemValue ?? "")])
  );
}

// 发送原始 WebSocket 数据，并把回调结果封装成 Promise。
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

// 关闭 WebSocket 客户端连接，兼容正常关闭和超时终止。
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

// 关闭 WebSocket 服务端及其全部客户端连接。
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

// 将收到的二进制数据按 UTF-8 展示，解码失败时回退到十六进制。
function formatReceivedPayload(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return String(buffer ?? "");
  }

  return buffer.toString("utf8");
}

// 广播数据没有发送端类型标记，因此同时展示可读文本、JSON、十六进制和十进制字节，避免二进制内容被误判。
function formatReceivedBroadcastPayload(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return String(buffer ?? "");
  }

  const text = buffer.toString("utf8");
  const trimmed = text.trim();
  const isPrintableText = !text.includes("\uFFFD")
    && [...text].every((character) => character === "\r" || character === "\n" || character === "\t" || character >= " ");
  const hex = buffer.toString("hex").replace(/(..)/g, "$1 ").trim();
  const decimal = [...buffer].join(", ");
  let jsonText = "";

  if (isPrintableText && trimmed) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed !== null && (typeof parsed === "object" || typeof parsed === "string" || typeof parsed === "number" || typeof parsed === "boolean")) {
        jsonText = JSON.stringify(parsed, null, 2);
      }
    } catch {
      // 普通文本不是 JSON 时继续展示原文。
    }
  }

  const lines = [
    `自动识别：${jsonText ? "JSON" : isPrintableText ? "UTF-8 普通文本" : "二进制/十六进制"}`,
    `字节长度：${buffer.length}`,
    `十六进制：${hex || "（空数据）"}`,
    `十进制字节：[${decimal}]`,
  ];

  if (isPrintableText) {
    lines.push(`普通文本：${text || "（空文本）"}`);
  }
  if (jsonText) {
    lines.push(`JSON 解析：\n${jsonText}`);
  }

  return lines.join("\n");
}

// 根据 TCP socket 的远端地址和端口生成客户端 ID。
function createTcpClientId(socket) {
  return `${normalizeIpAddress(socket.remoteAddress || "")}:${socket.remotePort || ""}`;
}

// 向 TCP socket 写入数据，并等待 drain 或错误结果。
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

// 建立一次性 TCP 连接发送数据，适用于 IP 段批量短连接发送。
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

// 批量向多个 TCP 目标发送数据，并统计成功失败数量。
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

// 封装 TCP socket 关闭流程，避免 close 回调长时间不返回。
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

// 绑定 UDP socket 到指定端口，端口为 0 时由系统随机分配。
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

// 发送 UDP 数据包，并把回调结果封装成 Promise。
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

// 批量向多个 UDP 目标发送数据，并统计成功失败数量。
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

// 关闭 UDP socket，并等待 close 事件完成。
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

// 清洗局域网扫描设备列表，保证字段类型和排序稳定。
function normalizeLanScanDevices(devices) {
  if (!Array.isArray(devices)) {
    return [];
  }

  return sortLanScanDevices(devices
    .filter((item) => item && typeof item === "object")
    .map((item) => {
      const openPorts = normalizeLanOpenPortEntries(item.openPorts);
      const mac = normalizeMacAddress(item.mac);

      return {
        hostname: sanitizeResolvedHostname(item.hostname) || "未解析",
        type: String(item.type || "未知设备"),
        ip: String(item.ip || ""),
        mac,
        // 厂商由 MAC 的 OUI 前缀推导，旧缓存没有这个字段时按 MAC 现算一次。
        vendor: String(item.vendor || "") || lookupMacVendor(mac),
        isNew: Boolean(item.isNew),
        discoveredAt: String(item.discoveredAt || ""),
        openPorts,
        portStatus: String(item.portStatus || ""),
        scanPort: String(item.scanPort ?? ""),
        // 以下为设备发现新增字段；旧 lanscanhistory.json 缺少时按"在线但无延迟"回退，保证历史结果仍可读。
        online: item.online === undefined ? true : Boolean(item.online),
        latencyMs: Number.isFinite(Number(item.latencyMs)) ? Number(item.latencyMs) : null,
        sources: Array.isArray(item.sources) ? item.sources.map((source) => String(source)).filter(Boolean) : [],
        macVisible: item.macVisible === undefined ? Boolean(mac) : Boolean(item.macVisible),
        macSource: String(item.macSource || (mac ? "arp" : "")),
        lastSeen: String(item.lastSeen || ""),
        nameSource: String(item.nameSource || ""),
      };
    })
    .filter((item) => item.ip));
}

function normalizeLanOpenPortEntries(openPorts) {
  if (!Array.isArray(openPorts)) {
    return [];
  }

  const seen = new Set();
  return openPorts
    .map((entry) => normalizeLanOpenPortEntry(entry))
    .filter(Boolean)
    .filter((entry) => {
      const key = `${entry.protocol}:${entry.port}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.port - b.port || a.protocol.localeCompare(b.protocol));
}

function normalizeLanOpenPortEntry(entry) {
  const port = typeof entry === "object" && entry !== null ? Number(entry.port) : Number(entry);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }

  return {
    port,
    // 旧缓存里 openPorts 只有端口号，历史结果按之前的 TCP 扫描语义展示。
    protocol: normalizeLanPortProtocol(typeof entry === "object" && entry !== null ? entry.protocol : "TCP"),
  };
}

// 规范化网络目标模式，未知值统一回退到单地址模式。
function normalizeNetworkTargetMode(value) {
  return value === "range" ? "range" : "single";
}

// 规范化消息类型，非法类型回退到指定默认值。
function normalizeMessageType(value, fallback = 0) {
  const type = Number(value);
  // 消息类型 0 代表 UTF-8 文本，不能用 `|| fallback`，否则会被误判为空值。
  return Number.isInteger(type) && type >= 0 && type <= 4 ? type : fallback;
}

// 展开 IP 段表达式，支持完整终止 IP、最后一段数字写法和 CIDR 三种写法。
function expandIpRange(input) {
  const text = String(input || "").trim();

  // CIDR 写法（例如 192.168.1.0/24）更贴近网管习惯，内部换算成起止地址后走同一套逻辑。
  const cidrMatch = text.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*\/\s*(\d{1,2})$/);
  if (cidrMatch) {
    const base = ipv4ToNumber(cidrMatch[1]);
    const prefix = Number.parseInt(cidrMatch[2], 10);
    if (base === null || !Number.isInteger(prefix) || prefix < 8 || prefix > 32) {
      throw new Error("CIDR 格式错误，例如：192.168.1.0/24");
    }

    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    // /31、/32 属于点对点或单主机，不做网络号/广播地址裁剪，避免把可用地址算没了。
    const start = (base & mask) >>> 0;
    const end = (start | (~mask >>> 0)) >>> 0;
    const hostStart = prefix <= 30 ? start + 1 : start;
    const hostEnd = prefix <= 30 ? end - 1 : end;
    return buildLanScanTargets(hostStart, hostEnd);
  }

  const match = text.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*-\s*(?:(\d{1,3}(?:\.\d{1,3}){3})|(\d{1,3}))$/);
  if (!match) {
    throw new Error("IP 段格式错误，例如：10.0.3.1-10.0.3.254 或 192.168.1.0/24");
  }

  const startIp = match[1];
  const endIp = match[2] || `${startIp.split(".").slice(0, 3).join(".")}.${match[3]}`;
  const start = ipv4ToNumber(startIp);
  const end = ipv4ToNumber(endIp);

  if (start === null || end === null || end < start) {
    throw new Error("IP 段范围无效");
  }

  return buildLanScanTargets(start, end);
}

// 把起止地址展开成待扫描 IP 列表，并统一执行数量上限校验。
function buildLanScanTargets(start, end) {
  if (end < start) {
    throw new Error("IP 段范围无效");
  }

  const count = end - start + 1;
  if (count > MAX_LAN_SCAN_HOSTS) {
    throw new Error(`一次最多扫描 ${MAX_LAN_SCAN_HOSTS} 个地址，请缩小 IP 段`);
  }

  return Array.from({ length: count }, (_, index) => numberToIpv4(start + index));
}

// 将 IPv4 字符串转换为无符号整数，便于范围计算和排序。
function ipv4ToNumber(ip) {
  const parts = String(ip).split(".").map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return null;
  }

  return parts.reduce((total, part) => (total << 8) + part, 0) >>> 0;
}

// 将无符号整数转换回 IPv4 字符串。
function numberToIpv4(value) {
  return [
    (value >>> 24) & 255,
    (value >>> 16) & 255,
    (value >>> 8) & 255,
    value & 255,
  ].join(".");
}

// 按固定并发数执行异步任务，避免批量网络操作打满资源。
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

function normalizeLanPortProtocol(protocol) {
  return /^UDP$/i.test(String(protocol || "")) ? "UDP" : "TCP";
}

function checkTcpPortOpen(ip, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(LAN_PORT_SCAN_TIMEOUT);

    const cleanup = () => {
      socket.removeAllListeners();
      socket.destroy();
    };

    socket.once("connect", () => {
      cleanup();
      resolve(true);
    });

    socket.once("timeout", () => {
      cleanup();
      resolve(false);
    });

    socket.once("error", () => {
      cleanup();
      resolve(false);
    });

    socket.connect(port, ip);
  });
}

function checkUdpPortOpen(ip, port) {
  return new Promise((resolve) => {
    const socket = dgram.createSocket("udp4");
    const payload = Buffer.from("mqtt-demo-port-scan");
    let settled = false;
    let timer = null;

    const finish = (isOpen) => {
      if (settled) {
        return;
      }

      settled = true;
      if (timer) {
        clearTimeout(timer);
      }
      socket.removeAllListeners();
      closeUdpSocket(socket).finally(() => resolve(isOpen));
    };

    socket.once("message", () => finish(true));
    socket.once("error", () => finish(false));

    socket.bind(0, () => {
      // UDP 没有握手，只有收到目标服务响应才判定开放；超时不把端口算作开放，避免误报。
      timer = setTimeout(() => finish(false), LAN_PORT_SCAN_TIMEOUT);
      socket.send(payload, Number(port), String(ip), (error) => {
        if (error) {
          finish(false);
        }
      });
    });
  });
}

// 扫描单个局域网主机：并发多种探测手段，任意一路命中即认定为在线设备。
// 只依赖 ICMP 会漏掉"禁 Ping 但 445/3389 开着"的 Windows 主机，因此这里把 TCP 端口探测和 ARP 表作为补充证据。
async function probeLanHost(ip, options = {}, arpTable = new Map(), portFilter = null) {
  const probeOptions = normalizeLanProbeOptions(options);
  const localEntry = getLocalIPv4Entry(ip);
  if (localEntry) {
    // 本机 IP 通常不会出现在本机 ARP 表里，直接从网卡信息补齐，避免扫描结果漏掉本机。
    return {
      hostname: os.hostname() || "本机",
      type: "本机",
      ip: localEntry.address,
      mac: localEntry.mac,
      vendor: lookupMacVendor(localEntry.mac),
      online: true,
      latencyMs: 0,
      sources: ["local"],
      arpMac: localEntry.mac,
      macSource: "iface",
      nameSource: "system",
      openPorts: [],
      lastSeen: new Date().toISOString(),
    };
  }

  const probeTasks = [arpTable.get(ip) || Promise.resolve("")];
  if (probeOptions.enableIcmp) {
    probeTasks.push(pingHostLatency(ip));
  }
  if (probeOptions.enableTcp) {
    // 端口扫描页需要指定端口的结果，普通设备发现走默认端口集；两者复用同一套探测代码。
    probeTasks.push(probeHostPorts(ip, portFilter || LAN_DEVICE_PROBE_PORTS));
  }

  const [mac, pingResult, portResult] = await Promise.all(probeTasks);
  const openPorts = portResult?.openPorts || [];
  const sources = [];
  if (pingResult?.reachable) {
    sources.push("icmp");
  }
  for (const port of openPorts) {
    sources.push(`tcp:${port}`);
  }
  if (mac) {
    sources.push("arp");
  }

  // "在线"只认主动响应（ICMP 或端口开放）。
  // 仅有 ARP 记录说明这台设备最近有过通信，不足以判定当前在线，但它确实是局域网内的设备，
  // 所以仍然收录（用户要的是"所有设备都能看到"），由前端以离线态展示，并保留 MAC 用于盘点。
  const online = Boolean(pingResult?.reachable) || openPorts.length > 0;
  if (!online && !mac) {
    return null;
  }

  let hostname = "";
  let nameSource = "";
  if (probeOptions.resolveName) {
    const netbiosName = await resolveNetbiosName(ip);
    if (netbiosName) {
      hostname = netbiosName;
      nameSource = "netbios";
    } else {
      const dnsName = await reverseLookupHostname(ip);
      if (dnsName) {
        hostname = dnsName;
        nameSource = "dns";
      }
    }
  }

  return {
    // 名称解析失败时先用 IP 占位，前端以"未命名设备"呈现，比直接显示"未解析"更好理解。
    hostname: hostname || ip,
    type: guessLanDeviceType(hostname, mac, ip, lookupMacVendor(mac), openPorts),
    ip,
    mac,
    vendor: lookupMacVendor(mac),
    online,
    latencyMs: pingResult?.reachable ? pingResult.latencyMs : null,
    sources,
    arpMac: mac,
    macSource: mac ? "arp" : "",
    nameSource,
    openPorts,
    lastSeen: new Date().toISOString(),
  };
}

// 规范化设备发现探测选项，缺省时保持"ICMP + 端口探测 + 名称解析"全开。
function normalizeLanProbeOptions(options = {}) {
  const source = options && typeof options === "object" ? options : {};
  return {
    enableIcmp: source.enableIcmp === undefined ? true : Boolean(source.enableIcmp),
    enableTcp: source.enableTcp === undefined ? true : Boolean(source.enableTcp),
    resolveName: source.resolveName === undefined ? true : Boolean(source.resolveName),
  };
}

// 检测目标主机是否可 Ping 通，并尽量解析延迟。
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

// 从不同语言的 ping 输出中解析延迟毫秒数。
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

// 格式化 Ping 延迟，解析失败时显示未知。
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

// 从系统 ARP 表中读取指定 IP 对应的 MAC 地址。
async function getArpMac(ip) {
  try {
    const { stdout } = await execFileAsync("arp", ["-a", ip], 1200);
    const macMatch = stdout.match(/([0-9a-f]{2}[:-]){5}[0-9a-f]{2}/i);
    return macMatch ? macMatch[0].replaceAll("-", ":").toUpperCase() : "";
  } catch {
    return "";
  }
}

// 通过反向 DNS 查询主机名，失败时返回空字符串。
async function reverseLookupHostname(ip) {
  try {
    const names = await dns.reverse(ip);
    return sanitizeResolvedHostname(names[0] || "");
  } catch {
    return "";
  }
}

// 过滤反向 DNS 的噪声结果。
// 很多路由器对内网私有地址会返回 "bogon"（RFC 1918 里"非公网地址"的俗称），
// 把它当设备名会让列表里出现一堆毫无意义的 "bogon"，此时按"未命名设备"处理更准确。
function sanitizeResolvedHostname(name) {
  const value = String(name || "").trim();
  if (!value) {
    return "";
  }

  const noisePattern = /^(bogon|localhost|localdomain|unknown|unknown-host|no-ptr|noptr|none|-+)$/i;
  if (noisePattern.test(value)) {
    return "";
  }

  // 纯数字或点分地址形态的"主机名"同样没有信息量。
  if (/^\d+(\.\d+){3}$/.test(value)) {
    return "";
  }

  return value;
}

// 探测目标主机是否响应 ICMP，并尽量解析出延迟。
async function pingHostLatency(ip) {
  const args = process.platform === "win32"
    ? ["-n", "1", "-w", String(LAN_ICMP_TIMEOUT_MS), ip]
    : ["-c", "1", "-W", "1", ip];

  const startedAt = Date.now();
  try {
    const { stdout } = await execFileAsync("ping", args, LAN_ICMP_TIMEOUT_MS + 800);
    return {
      reachable: true,
      // 部分系统语言下解析不到 time= 字段，用进程耗时兜底，避免延迟列空白。
      latencyMs: parsePingLatencyMs(stdout) ?? Math.max(1, Date.now() - startedAt),
    };
  } catch {
    return { reachable: false, latencyMs: null };
  }
}

// 并发探测一组 TCP 端口，用于在 ICMP 被禁用时仍然识别出在线设备。
async function probeHostPorts(ip, ports) {
  const openPorts = [];
  await runConcurrent(ports, Math.min(6, ports.length), async (port) => {
    if (await checkTcpPortOpen(ip, port)) {
      openPorts.push(port);
    }
  });

  return { openPorts: openPorts.sort((left, right) => left - right) };
}

// 读取一次系统 ARP 表并解析成 ip -> mac 映射。
// 逐 IP 调用 arp 在 /24 网段会产生 254 次进程调用，整表读取一次即可拿到全部同网段记录。
async function readArpTable() {
  const table = new Map();
  try {
    const { stdout } = await execFileAsync("arp", ["-a"], 2500);
    for (const line of String(stdout || "").split(/\r?\n/)) {
      const match = line.match(/^\s*(\d{1,3}(?:\.\d{1,3}){3})\s+([0-9a-f]{2}(?:[:-][0-9a-f]{2}){5})\s+/i);
      if (!match) {
        continue;
      }

      const mac = normalizeMacAddress(match[2]);
      if (mac) {
        table.set(match[1], mac);
      }
    }
  } catch {
    // ARP 表读取失败不影响其它探测手段，后续按"MAC 不可见"展示。
  }

  return table;
}

// 查询默认网关地址，用于向用户解释跨网段设备的 MAC 为什么拿不到。
function getDefaultGatewayIp() {
  const entries = getLocalIPv4Entries();
  if (!entries.length) {
    return "";
  }

  // 用本机网段推断最常见的网关地址（.1 和 .254），避免引入额外的系统查询命令。
  const first = entries[0].address;
  if (!first.includes(".")) {
    return "";
  }

  return `${first.split(".").slice(0, 3).join(".")}.1`;
}

// 内置常见 OUI 前缀表，用 MAC 反推厂商，仅用于展示，未命中时不猜测。
const MAC_OUI_VENDOR_TABLE = [
  ["000C29", "VMware"], ["005056", "VMware"], ["00155D", "Microsoft Hyper-V"],
  ["080027", "Oracle VirtualBox"], ["525400", "QEMU/KVM 虚拟网卡"],
  ["001C42", "Parallels"], ["00163E", "Xen 虚拟网卡"],
  ["001B21", "Intel"], ["001E67", "Intel"], ["0024D7", "Intel"], ["3C970E", "Intel"],
  ["4C3488", "Intel"], ["5CE0C5", "Intel"], ["7C7A91", "Intel"], ["8C1645", "Intel"],
  ["9CB6D0", "Intel"], ["A0A8CD", "Intel"], ["AC7BA1", "Intel"], ["D8FC93", "Intel"],
  ["E4A471", "Intel"], ["F8B156", "Intel"], ["34E12D", "Intel"], ["3C58C2", "Intel"],
  ["001E37", "Hewlett Packard"], ["0025B3", "Hewlett Packard"], ["3C4A92", "Hewlett Packard"],
  ["3CD92B", "Hewlett Packard"], ["6CC217", "Hewlett Packard"], ["9457A5", "Hewlett Packard"],
  ["B0A5A9", "Hewlett Packard"], ["D48564", "Hewlett Packard"], ["E4115B", "Hewlett Packard"],
  ["001676", "Dell"], ["002219", "Dell"], ["0024E8", "Dell"], ["18A99B", "Dell"],
  ["1866DA", "Dell"], ["44A842", "Dell"], ["5CF9DD", "Dell"], ["782BCB", "Dell"],
  ["848F69", "Dell"], ["A41F72", "Dell"], ["B88584", "Dell"], ["D4BED9", "Dell"],
  ["E0DB55", "Dell"], ["F8BC12", "Dell"], ["A45E60", "Dell"], ["D067E5", "Dell"], ["F04DA2", "Dell"],
  ["001A8C", "Lenovo"], ["0021CC", "Lenovo"], ["00259C", "Lenovo"], ["0894EF", "Lenovo"],
  ["3C9180", "Lenovo"], ["54EE75", "Lenovo"], ["6C5AB0", "Lenovo"], ["74E543", "Lenovo"],
  ["A48CDB", "Lenovo"], ["C85B76", "Lenovo"], ["E86A64", "Lenovo"],
  ["0022FB", "ASUSTek"], ["002618", "ASUSTek"], ["08606E", "ASUSTek"], ["107B44", "ASUSTek"],
  ["1C872C", "ASUSTek"], ["2C56DC", "ASUSTek"], ["305A3A", "ASUSTek"], ["40167E", "ASUSTek"],
  ["50465D", "ASUSTek"], ["704D7B", "ASUSTek"], ["9C5C8E", "ASUSTek"], ["AC220B", "ASUSTek"],
  ["BCEE7B", "ASUSTek"], ["D850E6", "ASUSTek"], ["F832E4", "ASUSTek"],
  ["001E10", "Huawei"], ["00259E", "Huawei"], ["002B0E", "Huawei"], ["04BD70", "Huawei"],
  ["0C96BF", "Huawei"], ["10474B", "Huawei"], ["28E34E", "Huawei"], ["34CDBE", "Huawei"],
  ["3CDFBD", "Huawei"], ["48DB50", "Huawei"], ["5CA86A", "Huawei"], ["70723C", "Huawei"],
  ["781DBA", "Huawei"], ["84A8E4", "Huawei"], ["9C28EF", "Huawei"], ["C81FBE", "Huawei"],
  ["DC094C", "Huawei"], ["E0247F", "Huawei"], ["F8E811", "Huawei"],
  ["0022AA", "H3C/新华三"], ["002389", "H3C/新华三"], ["3C8C40", "H3C/新华三"],
  ["5CDD70", "H3C/新华三"], ["70F96D", "H3C/新华三"], ["B4A382", "H3C/新华三"],
  ["C4CAD9", "H3C/新华三"], ["F4E3FB", "H3C/新华三"],
  ["001D0F", "TP-Link"], ["002127", "TP-Link"], ["002719", "TP-Link"], ["14CC20", "TP-Link"],
  ["1C61B4", "TP-Link"], ["3C46D8", "TP-Link"], ["50C7BF", "TP-Link"], ["54C80F", "TP-Link"],
  ["60E327", "TP-Link"], ["6466B3", "TP-Link"], ["74DA88", "TP-Link"], ["94D9B3", "TP-Link"],
  ["A42BB0", "TP-Link"], ["B0958E", "TP-Link"], ["C006C3", "TP-Link"], ["D8CEC8", "TP-Link"],
  ["EC086B", "TP-Link"], ["F4F26D", "TP-Link"], ["F81A67", "TP-Link"],
  ["001A79", "TP-Link (企业级)"], ["0009B0", "Onkyo"],
  ["001CB3", "Apple"], ["002332", "Apple"], ["00236C", "Apple"],
  ["002500", "Apple"], ["002608", "Apple"], ["041E64", "Apple"], ["04489A", "Apple"],
  ["086D41", "Apple"], ["0C3021", "Apple"], ["1093E9", "Apple"], ["18AF61", "Apple"],
  ["28CFDA", "Apple"], ["3451C9", "Apple"], ["3C0754", "Apple"], ["40D32D", "Apple"],
  ["44D884", "Apple"], ["4C8D79", "Apple"], ["5855CA", "Apple"], ["60FACD", "Apple"],
  ["6C4008", "Apple"], ["70DEE2", "Apple"], ["7CD1C3", "Apple"], ["8863DF", "Apple"],
  ["8C8590", "Apple"], ["9801A7", "Apple"], ["A4C361", "Apple"], ["AC87A3", "Apple"],
  ["B065BD", "Apple"], ["B8C75D", "Apple"], ["C82A14", "Apple"], ["D02598", "Apple"],
  ["DC2B2A", "Apple"], ["E0F847", "Apple"], ["F0DBF8", "Apple"], ["F45C89", "Apple"],
  ["0017C8", "Kyocera"], ["001E0B", "Canon"], ["00248C", "Canon"], ["2C9EF4", "Canon"],
  ["3C2AF4", "Canon"], ["888717", "Canon"], ["F48139", "Canon"],
  ["001811", "HP 打印机"], ["0021B7", "Lexmark"], ["0026AB", "Seiko Epson"],
  ["44D244", "Seiko Epson"], ["64EB8C", "Seiko Epson"],
  ["A4EE57", "Seiko Epson"], ["AC1826", "Seiko Epson"],
  ["001B2F", "NETGEAR"], ["0024B2", "NETGEAR"], ["20E52A", "NETGEAR"], ["2C3033", "NETGEAR"],
  ["3894ED", "NETGEAR"], ["44944A", "NETGEAR"], ["6CB0CE", "NETGEAR"], ["9C3DCF", "NETGEAR"],
  ["A040A0", "NETGEAR"], ["B03956", "NETGEAR"], ["C40415", "NETGEAR"], ["E091F5", "NETGEAR"],
  ["001C10", "Cisco-Linksys"], ["002129", "Cisco-Linksys"], ["48F8B3", "Cisco-Linksys"],
  ["00000C", "Cisco"], ["001A2F", "Cisco"], ["002290", "Cisco"], ["0023EA", "Cisco"],
  ["3C0E23", "Cisco"], ["58971E", "Cisco"], ["6C416A", "Cisco"], ["A0ECF9", "Cisco"],
  ["001CB3", "Xiaomi"], ["009EC8", "Xiaomi"], ["0C1DAF", "Xiaomi"], ["102AB3", "Xiaomi"],
  ["185936", "Xiaomi"], ["20828C", "Xiaomi"], ["286C07", "Xiaomi"], ["3C4781", "Xiaomi"],
  ["F0B429", "Xiaomi"], ["F8A45F", "Xiaomi"],
  ["001CDF", "Belkin"], ["08863B", "Belkin"], ["944452", "Belkin"], ["B4750E", "Belkin"],
  ["0013EF", "D-Link"], ["0015E9", "D-Link"], ["001B11", "D-Link"], ["14D64D", "D-Link"],
  ["1CBDB9", "D-Link"], ["340804", "D-Link"], ["5CD998", "D-Link"], ["78321B", "D-Link"],
  ["84C9B2", "D-Link"], ["B8A386", "D-Link"], ["C8BE19", "D-Link"], ["CCB255", "D-Link"],
  ["00156D", "Ubiquiti"], ["002722", "Ubiquiti"], ["0418D6", "Ubiquiti"], ["24A43C", "Ubiquiti"],
  ["44D9E7", "Ubiquiti"], ["687251", "Ubiquiti"], ["74ACB9", "Ubiquiti"], ["788A20", "Ubiquiti"],
  ["802AA8", "Ubiquiti"], ["B4FBE4", "Ubiquiti"], ["DC9FDB", "Ubiquiti"], ["E063DA", "Ubiquiti"],
  ["F09FC2", "Ubiquiti"], ["FCECDA", "Ubiquiti"],
  ["001217", "Cisco Meraki"], ["881544", "Cisco Meraki"], ["E0CBBC", "Cisco Meraki"],
  ["0013A9", "Sony"], ["080046", "Sony"], ["30F9ED", "Sony"], ["78843C", "Sony"],
  ["A0E453", "Sony"], ["FC0FE6", "Sony"],
  ["002454", "Samsung"], ["002637", "Samsung"], ["08D42B", "Samsung"], ["1077B1", "Samsung"],
  ["1C5A3E", "Samsung"], ["2C440B", "Samsung"], ["38AA3C", "Samsung"], ["5001BB", "Samsung"],
  ["5C0A5B", "Samsung"], ["78471D", "Samsung"], ["8425DB", "Samsung"], ["943BB0", "Samsung"],
  ["B0DF3A", "Samsung"], ["C8BA94", "Samsung"], ["E8508B", "Samsung"], ["F409D8", "Samsung"],
  ["0024E4", "Withings"], ["00E04C", "Realtek"], ["52540A", "QEMU"],
  ["001CC4", "HP 服务器"], ["003048", "Super Micro"],
  ["0CC47A", "Super Micro"], ["3CE1A1", "Super Micro"], ["AC1F6B", "Super Micro"],
  ["001B78", "Hikvision"], ["04495C", "Hikvision"], ["18682D", "Hikvision"],
  ["2857A9", "Hikvision"], ["4419B6", "Hikvision"], ["4C3C16", "Hikvision"],
  ["54C4A9", "Hikvision"], ["58BB1C", "Hikvision"], ["A41437", "Hikvision"],
  ["BC0F9A", "Hikvision"], ["C0562D", "Hikvision"], ["C4B5E4", "Hikvision"],
  ["E0CA3C", "Hikvision"], ["F4AFE7", "Hikvision"],
  ["001C3F", "Dahua"], ["0898B9", "Dahua"], ["3C1160", "Dahua"], ["4C11BF", "Dahua"],
  ["6C1C71", "Dahua"], ["9002A9", "Dahua"], ["9C144D", "Dahua"],
  ["BC325F", "Dahua"], ["E0508B", "Dahua"], ["E4246C", "Dahua"],
  ["000FE2", "Hangzhou H3C"], ["001122", "Cimsys"],
  ["0011D8", "ASUSTek Computer"], ["001FC6", "ASUSTek Computer"],
  ["0026 5A", "Dell"], ["D067E5", "Dell"], ["F04DA2", "Dell"],
  ["608334", "Huawei Device"], ["D0577B", "Huawei Device"],
  ["000D3A", "Microsoft"], ["0017FA", "Microsoft"], ["001DD8", "Microsoft"],
  ["281878", "Microsoft"], ["485073", "Microsoft"], ["58AC78", "Microsoft"],
  ["7C1E52", "Microsoft"], ["C83F26", "Microsoft"], ["DCB4C4", "Microsoft"],
  ["00155D", "Microsoft Hyper-V"], ["0003FF", "Microsoft Virtual PC"],
  // 02 开头属于本地管理地址（手机热点、隐私 MAC、虚拟网卡常见），单独标注避免误判为某厂商设备。
  ["02", "本地管理地址（随机 MAC）"],
];

// OUI 前缀索引，避免每次查询都遍历表。
const MAC_VENDOR_INDEX = (() => {
  const index = new Map();
  for (const [prefix, vendor] of MAC_OUI_VENDOR_TABLE) {
    const key = String(prefix).replace(/[^0-9a-f]/gi, "").toUpperCase();
    if (key.length >= 2 && !index.has(key)) {
      index.set(key, vendor);
    }
  }
  return index;
})();

// 根据 MAC 的 OUI 前缀推导厂商；未命中或参数不合法时返回空字符串。
function lookupMacVendor(mac) {
  const normalized = normalizeMacAddress(mac).replace(/:/g, "");
  if (normalized.length < 6) {
    return "";
  }

  // 先按 6 位 OUI 精确匹配，再退到前 2 位判断虚拟/随机地址。
  return MAC_VENDOR_INDEX.get(normalized.slice(0, 6)) || MAC_VENDOR_INDEX.get(normalized.slice(0, 2)) || "";
}

// 通过 NetBIOS 名称服务（UDP 137）查询主机名。
// Windows 主机的反向 DNS 往往查不到，但 NetBIOS 名称几乎总能拿到，是名称解析的首选手段。
function resolveNetbiosName(ip) {
  return new Promise((resolve) => {
    let settled = false;
    const socket = dgram.createSocket("udp4");

    const finish = (name) => {
      if (settled) {
        return;
      }
      settled = true;
      socket.removeAllListeners();
      try {
        socket.close();
      } catch {
        // socket 已关闭时忽略。
      }
      resolve(name);
    };

    const timer = setTimeout(() => finish(""), LAN_NAME_RESOLVE_TIMEOUT);

    socket.once("message", (message) => {
      clearTimeout(timer);
      finish(parseNetbiosResponse(message));
    });
    socket.once("error", () => {
      clearTimeout(timer);
      finish("");
    });

    socket.send(buildNetbiosQuery(), 137, ip, (error) => {
      if (error) {
        clearTimeout(timer);
        finish("");
      }
    });
  });
}

// 构造 NetBIOS 名称查询报文：询问该主机的所有已注册名称（通配符 *）。
function buildNetbiosQuery() {
  const transactionId = crypto.randomBytes(2);
  const header = Buffer.alloc(12);
  transactionId.copy(header, 0);
  header.writeUInt16BE(0x0000, 2); // 标准查询
  header.writeUInt16BE(1, 4); // 1 个问题
  header.writeUInt16BE(0, 6);
  header.writeUInt16BE(0, 8);
  header.writeUInt16BE(0, 10);

  // NetBIOS 名称按半字节编码，'*' 补零后得到固定的 CKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA。
  const question = Buffer.concat([
    Buffer.from([0x20]),
    Buffer.from("CKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "ascii"),
    Buffer.from([0x00]),
    Buffer.from([0x00, 0x21]), // NBSTAT
    Buffer.from([0x00, 0x01]), // IN
  ]);

  return Buffer.concat([header, question]);
}

// 解析 NetBIOS 名称响应，优先取唯一名称（<00>），其次取工作组/其它已注册名称。
function parseNetbiosResponse(message) {
  const buffer = Buffer.isBuffer(message) ? message : Buffer.from(message || []);
  if (buffer.length < 12) {
    return "";
  }

  const questionCount = buffer.readUInt16BE(4);
  const answerCount = buffer.readUInt16BE(6);
  if (answerCount < 1) {
    return "";
  }

  // 跳过问题区（名称 + type + class）。
  let offset = 12;
  for (let index = 0; index < questionCount; index += 1) {
    while (offset < buffer.length && buffer[offset] !== 0) {
      offset += buffer[offset] + 1;
    }
    offset += 5;
  }

  if (offset + 12 > buffer.length) {
    return "";
  }

  // 答案区固定结构：名称指针 + type + class + TTL + RDLENGTH，其后是 NBSTAT 的名称数组。
  offset += 2 + 2 + 2 + 4;
  const dataLength = buffer.readUInt16BE(offset);
  offset += 2;
  if (dataLength < 1 || offset + dataLength > buffer.length) {
    return "";
  }

  const nameCount = buffer[offset];
  offset += 1;

  let fallback = "";
  for (let index = 0; index < nameCount; index += 1) {
    const entryOffset = offset + index * 18;
    if (entryOffset + 18 > buffer.length) {
      break;
    }

    const rawName = buffer.subarray(entryOffset, entryOffset + 15).toString("ascii").replace(/\0.*$/, "").trim();
    const suffix = buffer[entryOffset + 15];
    const flags = buffer.readUInt16BE(entryOffset + 16);
    const isGroup = (flags & 0x8000) !== 0;

    if (!rawName || rawName === "*" || rawName.startsWith("\u0001\u0002")) {
      continue;
    }

    if (suffix === 0x00 && !isGroup) {
      // <00> 唯一名称就是主机名，直接返回。
      return rawName;
    }

    if ((suffix === 0x20 || suffix === 0x03) && !isGroup) {
      // <20> 文件共享服务名同样等于主机名，作为次级候选。
      fallback = fallback || rawName;
    }
  }

  return fallback;
}

// 执行外部命令并按 Buffer 读取输出，避免系统编码差异直接报错。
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

// 解码命令输出；当前解析目标以 ASCII 为主，使用 UTF-8 兜底。
function decodeCommandOutput(buffer) {
  if (!buffer) {
    return "";
  }

  // arp 输出里我们只解析 MAC 地址，ASCII 字符足够；避免在 Node 中使用不支持的 gbk 编码。
  return buffer.toString("utf8");
}

// 根据主机名、MAC、厂商、IP 和开放端口粗略推断局域网设备类型。
function guessLanDeviceType(hostname, mac, ip, vendor = "", openPorts = []) {
  const text = `${hostname || ""} ${mac || ""} ${ip || ""} ${vendor || ""}`.toLowerCase();
  const ports = new Set((openPorts || []).map((entry) => (typeof entry === "object" && entry !== null ? Number(entry.port) : Number(entry))));
  if (/(printer|print|hp |canon|epson|brother|laserjet|deskjet|lexmark|kyocera)/.test(text)) {
    return "打印机";
  }
  if (/(camera|cam|ipc|hikvision|dahua|xmeye|yoosee|海康|大华)/.test(text)) {
    return "摄像头";
  }
  if (/(vmware|virtualbox|hyper-v|qemu|parallels|xen|virtual)/.test(text)) {
    return "虚拟设备";
  }
  if (/(router|gateway|openwrt|tplink|tp-link|huawei|xiaomi|miwifi|meraki|ubiquiti|netgear|d-link|linksys|belkin|h3c|xdr)/.test(text) || /\.1$/.test(ip)) {
    return "路由器";
  }
  if (/(laptop|notebook|macbook)/.test(text)) {
    return "笔记本";
  }
  if (/(desktop|pc-|workstation)/.test(text)) {
    return "电脑";
  }
  if (/(phone|iphone|android|ipad|samsung|xiaomi|honor|huawei)/.test(text)) {
    return "移动设备";
  }
  if (/(nas|synology|qnap|diskstation)/.test(text)) {
    return "存储设备";
  }
  if (/(apple|mac)/.test(text)) {
    return "Apple 设备";
  }
  // 名称无法判断时用端口特征兜底：135/139/445 是 Windows 主机的典型组合。
  if (ports.has(445) || ports.has(139) || ports.has(135)) {
    return "电脑";
  }
  if (ports.has(9100) || ports.has(515) || ports.has(631)) {
    return "打印机";
  }
  if (ports.has(554)) {
    return "摄像头";
  }
  if (ports.has(23) || ports.has(22)) {
    return "网络设备";
  }
  return "未知设备";
}

// 按 IP 地址从小到大排序局域网扫描结果。
function sortLanScanDevices(devices) {
  return [...devices].sort((left, right) => {
    const leftIp = ipv4ToNumber(left.ip) ?? 0;
    const rightIp = ipv4ToNumber(right.ip) ?? 0;
    return leftIp - rightIp;
  });
}

// 获取优先级最高的本机 IPv4 地址。
function getLocalIPv4() {
  const entries = getLocalIPv4Entries();
  return entries[0]?.address || "未找到";
}

// 查找指定 IP 是否属于本机网卡地址。
function getLocalIPv4Entry(ip) {
  const targetIp = String(ip || "").trim();
  if (!targetIp) {
    return null;
  }

  return getLocalIPv4Entries().find((entry) => entry.address === targetIp) || null;
}

// 枚举本机所有非回环 IPv4 地址，并按可用性排序。
function getLocalIPv4Entries() {
  const interfaces = os.networkInterfaces();
  const localEntries = [];
  for (const [interfaceName, interfaceEntries] of Object.entries(interfaces)) {
    for (const entry of interfaceEntries || []) {
      if (entry.family === "IPv4" && !entry.internal) {
        localEntries.push({
          interfaceName,
          address: entry.address,
          mac: normalizeMacAddress(entry.mac),
        });
      }
    }
  }
  return localEntries.sort(compareLocalIPv4Entries);
}

// 比较两个本机 IPv4 地址的优先级。
function compareLocalIPv4Entries(left, right) {
  return getLocalIPv4Priority(left.address) - getLocalIPv4Priority(right.address);
}

// 计算本机 IPv4 地址优先级，私有地址优先于链路本地地址。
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

// 规范化 MAC 地址格式，过滤无效的全零地址。
function normalizeMacAddress(mac) {
  const value = String(mac || "").trim();
  if (!value || value === "00:00:00:00:00:00") {
    return "";
  }

  return value.replaceAll("-", ":").toUpperCase();
}

// Aedes 传入的用户名和密码可能是 Buffer，统一按 MQTTnet 使用的 UTF-8 文本解析。
function bufferToUtf8(value) {
  if (value === undefined || value === null) {
    return "";
  }
  return Buffer.isBuffer(value) ? value.toString("utf8") : String(value);
}

// 与 C# Sha1Util.HmacSHA1Encrypt 保持一致：HMAC-SHA1 结果使用 Base64 编码。
function createMqttDevicePassword(clientId) {
  return crypto
    .createHmac("sha1", MQTT_SERVER_DEVICE_PASSWORD_KEY)
    .update(String(clientId), "utf8")
    .digest("base64");
}

// 密码比较使用固定时间比较，避免直接字符串比较带来的时序信息泄露。
function timingSafeStringEqual(actual, expected) {
  const actualBuffer = Buffer.from(String(actual), "utf8");
  const expectedBuffer = Buffer.from(String(expected), "utf8");
  return actualBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function parsePowerShellJson(stdout) {
  const text = String(stdout || "").trim();
  if (!text) return [];

  try {
    const data = JSON.parse(text);
    return Array.isArray(data) ? data : [data];
  } catch (error) {
    console.error("解析 PowerShell JSON 输出失败:", error);
    return [];
  }
}

function stripCommandTokenQuotes(value) {
  const text = String(value || "").trim();
  if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
    return text.slice(1, -1);
  }
  return text;
}

function getExecutablePathFromCommand(commandLine) {
  const command = String(commandLine || "").trim();
  if (!command || command === "-") return "";

  const quotedMatch = command.match(/^"([^"]+?\.exe)"(?:\s|$)/i) || command.match(/^'([^']+?\.exe)'(?:\s|$)/i);
  if (quotedMatch) {
    return quotedMatch[1];
  }

  const exeIndex = command.toLowerCase().indexOf(".exe");
  if (exeIndex === -1) {
    return stripCommandTokenQuotes(command.split(/\s+/)[0]);
  }

  return stripCommandTokenQuotes(command.slice(0, exeIndex + 4));
}

async function getExecutableIconPath(executablePath) {
  if (!executablePath || process.platform !== 'win32') {
    return null;
  }

  // 使用 PowerShell 获取文件图标
  const script = `
    $shell = New-Object -ComObject Shell.Application
    $folder = $shell.NameSpace((Split-Path -Parent '${executablePath}'))
    $file = $folder.ParseName((Split-Path -Leaf '${executablePath}'))
    $icon = $file.GetThumbnail(256, 256) # 获取 256x256 的缩略图，作为图标
    $base64 = [System.Convert]::ToBase64String($icon.ToArray())
    Write-Output "data:image/png;base64,$base64"
  `;

  try {
    const { stdout } = await execAsync(`powershell -NoProfile -Command "${script}"`);
    const base64Icon = stdout.trim();
    return base64Icon;
  } catch (error) {
    console.warn(`获取 ${executablePath} 的图标失败:`, error.message);
    return null;
  }
}

// IP 归属地缓存，避免重复查询
const ipLocationCache = new Map();
// IP2Region 查询实例按需创建，避免启动时同步加载数据库文件阻塞界面。
let ipSearcher = null;

async function ensureIpSearcher() {
  if (!ipSearcher) {
    ipSearcher = ip2region.create();
  }
  return ipSearcher;
}

async function resolveIpLocation(ip) {
  // 提取纯 IP 地址（去除端口号）
  const pureIp = ip.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  
  // 跳过本地地址和保留地址
  if (!pureIp || pureIp === '*' || pureIp === '0.0.0.0' || pureIp === '::' || 
      pureIp === '127.0.0.1' || pureIp === '::1' || pureIp.startsWith('192.168.') ||
      pureIp.startsWith('10.') || pureIp.startsWith('172.16.') || pureIp.startsWith('172.17.') ||
      pureIp.startsWith('172.18.') || pureIp.startsWith('172.19.') || pureIp.startsWith('172.20.') ||
      pureIp.startsWith('172.21.') || pureIp.startsWith('172.22.') || pureIp.startsWith('172.23.') ||
      pureIp.startsWith('172.24.') || pureIp.startsWith('172.25.') || pureIp.startsWith('172.26.') ||
      pureIp.startsWith('172.27.') || pureIp.startsWith('172.28.') || pureIp.startsWith('172.29.') ||
      pureIp.startsWith('172.30.') || pureIp.startsWith('172.31.') ||
      pureIp.startsWith('fe80:') || pureIp.startsWith('fc00:') || pureIp.startsWith('fd00:')) {
    return '本地';
  }

  // 检查缓存
  if (ipLocationCache.has(pureIp)) {
    return ipLocationCache.get(pureIp);
  }

  try {
    const searcher = await ensureIpSearcher();
    const result = await new Promise((resolve, reject) => {
      searcher.btreeSearch(pureIp, (err, res) => {
        if (err) reject(err);
        else resolve(res);
      });
    });
    if (result && result.region) {
      // region 格式为 "中国|0|广东省|深圳市|联通"，转换为更友好的显示
      const parts = result.region.split('|').filter(p => p && p !== '0');
      const location = parts.join(' ');
      ipLocationCache.set(pureIp, location || '未知');
      return location || '未知';
    }
    ipLocationCache.set(pureIp, '未知');
    return '未知';
  } catch (error) {
    ipLocationCache.set(pureIp, '查询失败');
    return '查询失败';
  }
}

function runElevatedPowerShell(script) {
  const encodedCommand = Buffer.from(script, "utf16le").toString("base64");
  const command = `powershell.exe -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encodedCommand}`;

  return new Promise((resolve, reject) => {
    sudo.exec(command, { name: "MQTT Demo" }, (error, stdout, stderr) => {
      if (error) {
        error.stderr = stderr;
        reject(error);
        return;
      }
      resolve(stdout);
    });
  });
}

async function getProcessCommandMap() {
  if (process.platform !== "win32") {
    return {};
  }

  const now = Date.now();
  if (processCommandMapCache && now - processCommandMapCacheAt < PROCESS_COMMAND_CACHE_MS) {
    return processCommandMapCache;
  }
  if (processCommandMapPromise) {
    return processCommandMapPromise;
  }

  const script = `
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding = $utf8NoBom
try {
  $processes = Get-CimInstance Win32_Process -ErrorAction Stop
} catch {
  $processes = Get-WmiObject Win32_Process -ErrorAction Stop
}
$processes |
  Select-Object ProcessId,Name,ExecutablePath,CommandLine |
  ConvertTo-Json -Compress -Depth 2
`;

  processCommandMapPromise = (async () => {
    const processMap = {};
    try {
      const stdout = await runElevatedPowerShell(script);
      for (const item of parsePowerShellJson(stdout)) {
        if (!item || item.ProcessId == null) continue;

        const pid = String(item.ProcessId);
        const commandLine = String(item.CommandLine || "").trim();
        const executablePath = String(item.ExecutablePath || "").trim();
        const processName = String(item.Name || "").trim();

        // CommandLine 在部分系统/受保护进程上可能为空，保底用可执行文件路径和进程名，避免表格完全失去定位信息。
        processMap[pid] = {
          command: commandLine || executablePath || processName || "-",
          executablePath,
          name: processName || (executablePath ? path.basename(executablePath) : "-"),
        };
      }
    } catch (error) {
      console.error("使用管理员权限获取进程执行命令失败:", error.stderr || error.message || error);
    }

    processCommandMapCache = processMap;
    processCommandMapCacheAt = Date.now();
    return processMap;
  })().finally(() => {
    processCommandMapPromise = null;
  });

  return processCommandMapPromise;
}

async function getProcessNameMap() {
  if (process.platform !== "win32") {
    return {};
  }

  return new Promise((resolve) => {
    execFile("powershell.exe", [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-Command",
      "Get-Process | Select-Object Id,ProcessName | ConvertTo-Json -Compress"
    ], {
      windowsHide: true,
      maxBuffer: 1024 * 1024 * 8,
    }, (error, stdout) => {
      if (error) {
        resolve({});
        return;
      }

      const processMap = {};
      for (const item of parsePowerShellJson(stdout)) {
        if (item && item.Id != null && item.ProcessName) {
          processMap[String(item.Id)] = `${item.ProcessName}.exe`;
        }
      }
      resolve(processMap);
    });
  });
}

function parseNetstatLine(line, statusMap) {
  const parts = String(line || "").trim().split(/\s+/);
  const protocol = parts[0] || "";

  if (/^TCP$/i.test(protocol) && parts.length >= 5) {
    const rawStatus = parts[3] || "";
    return {
      protocol: "TCP",
      localAddress: parts[1] || "-",
      remoteAddress: parts[2] || "-",
      state: rawStatus ? (statusMap[rawStatus] || rawStatus) : "-",
      pid: parts[4] || "-",
    };
  }

  if (/^UDP$/i.test(protocol) && parts.length >= 4) {
    return {
      protocol: "UDP",
      localAddress: parts[1] || "-",
      remoteAddress: parts[2] || "-",
      state: "-",
      pid: parts[3] || "-",
    };
  }

  return null;
}

async function locateNetworkProcessFile(payload) {
  const executablePath = String(payload?.executablePath || "").trim();
  const commandPath = getExecutablePathFromCommand(payload?.processCommand);
  const targetPath = executablePath || commandPath;

  if (!targetPath || targetPath === "-") {
    return { ok: false, message: "当前连接没有可定位的执行路径" };
  }

  try {
    await fsPromises.access(targetPath, fs.constants.F_OK);
  } catch {
    return { ok: false, message: `文件不存在或无权限访问：${targetPath}` };
  }

  shell.showItemInFolder(targetPath);
  return { ok: true, path: targetPath };
}

// 获取当前网络连接信息
async function getNetworkConnectionInfo() {
  const { exec } = require("child_process");
  const { promisify } = require("util");
  const execAsync = promisify(exec);

  // 状态翻译
  const statusMap = {
    ESTABLISHED: "已建立",
    LISTENING: "监听中",
    TIME_WAIT: "等待关闭",
    CLOSE_WAIT: "等待关闭",
    SYN_SENT: "发送请求",
    SYN_RECEIVED: "收到响应",
    FIN_WAIT_1: "等待关闭1",
    FIN_WAIT_2: "等待关闭2",
    CLOSING: "关闭中",
    LAST_ACK: "最后确认",
    CLOSED: "已关闭",
  };

  try {
    // sudo-prompt 会通过 UAC 拉起本机管理员 PowerShell，读取普通权限拿不到的 CommandLine。
    const [processMap, processNameMap] = await Promise.all([
      getProcessCommandMap(),
      getProcessNameMap(),
    ]);

    // 获取活动连接（netstat）
    let connections = [];
    try {
      // 使用 PowerShell 执行 netstat，确保 UTF-8 输出
      const { stdout: netstatOutput } = await execAsync(
        'powershell -NoProfile -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; netstat -ano"'
      );
      const lines = netstatOutput.split("\n");

      // 过滤有效数据行
      const dataLines = lines.filter((line) => {
        const trimmed = line.trim();
        // 跳过空行、标题行
        if (!trimmed) return false;
        if (trimmed.startsWith("Active") || trimmed.startsWith("Proto") || trimmed.includes("----")) return false;
        return true;
      });

      const connectionPromises = dataLines.map(async (line) => {
        const connection = parseNetstatLine(line, statusMap);
        if (!connection) return null;

        const processInfo = processMap[connection.pid] || {};
        const executablePath = processInfo.executablePath || getExecutablePathFromCommand(processInfo.command);
        const iconPath = await getExecutableIconPath(executablePath); // 获取图标路径
        const ipLocation = await resolveIpLocation(connection.remoteAddress); // 解析 IP 归属地

        return {
          ...connection,
          processName: processInfo.name || processNameMap[connection.pid] || "-",
          processCommand: processInfo.command || "-",
          executablePath: executablePath,
          iconPath: iconPath, // 添加图标路径
          ipLocation: ipLocation, // 添加 IP 归属地
        };
      });
      connections = (await Promise.all(connectionPromises)).filter(Boolean);
    } catch (e) {
      console.error("获取网络连接失败:", e);
    }

    return {
      connections,
    };
  } catch (error) {
    console.error("获取网络信息失败:", error);
    return {
      connections: [],
      error: error.message,
    };
  }
}

// 规范化远端 IP 展示，处理 IPv6 栈下的 IPv4 映射地址。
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

// 获取应用窗口和托盘使用的图标路径。
function getAppIconPath() {
  // 打包图标统一使用 build-assets/app-icon.ico。
  // 之前窗口图标指向 app.ico，但 package.json 的 files 没有把 app.ico 打进 asar，
  // 导致打包后的窗口/任务栏图标可能继续显示 Electron 默认图标或旧缓存。
  return path.join(__dirname, "..", "build-assets", "app-icon.ico");
}

const mqttService = new MqttService();
let appTray = null;

// 开发期验证脚本（scripts/test-lan-scan.js）需要直接调用内部函数。
// 用 process.versions.electron 区分真实 Electron 运行时和纯 Node 环境，正常运行的主进程不会走到这里。
if (!process.versions.electron) {
  module.exports = {
    MqttService,
    expandIpRange,
    buildLanScanTargets,
    normalizeLanScanDevices,
    normalizeLanProbeOptions,
    probeLanHost,
    probeHostPorts,
    pingHostLatency,
    readArpTable,
    resolveNetbiosName,
    lookupMacVendor,
    guessLanDeviceType,
    sanitizeResolvedHostname,
    normalizeMacAddress,
    getLocalIPv4,
    getLocalIPv4Entries,
    getDefaultGatewayIp,
    parsePingLatencyMs,
    ipv4ToNumber,
    numberToIpv4,
  };
}

// 从后台唤醒已有主窗口，并置前聚焦。
function showMainWindowFromBackground() {
  const mainWindow = mqttService.mainWindow;
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  // 第二次启动或托盘唤醒时强制显示已有窗口，避免误以为程序没有打开。
  mainWindow.show();
  mainWindow.focus();
}

// 创建系统托盘菜单，提供主题色、关于和退出入口。
function createTray() {
  const iconPath = getAppIconPath();
  appTray = new Tray(iconPath);

  const trayMenu = Menu.buildFromTemplate([
    {
      label: "关于",
      click: () => {
        if (mqttService.mainWindow && !mqttService.mainWindow.isDestroyed()) {
          showMainWindowFromBackground();
          mqttService.mainWindow.webContents.send("tray:about");
        }
      },
    },
    {
      label: "设置主题色",
      click: () => {
        if (mqttService.mainWindow && !mqttService.mainWindow.isDestroyed()) {
          // 颜色选择器在渲染进程中创建；先唤醒窗口，避免弹窗被隐藏在后台。
          showMainWindowFromBackground();
          mqttService.mainWindow.webContents.send("tray:theme-color");
        }
      },
    },
    { type: "separator" },
    {
      label: "开发者工具",
      click: () => {
        const mainWindow = mqttService.mainWindow;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.openDevTools();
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

  appTray.setToolTip("春杰开发工具箱");
  appTray.setTitle("春杰开发工具箱");
  appTray.setContextMenu(trayMenu);

  appTray.on("click", () => {
    showMainWindowFromBackground();
  });
}

// 生成启动 loading 窗口的内联 HTML。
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

// 创建无边框 loading 窗口，等待主窗口首屏初始化完成。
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

// 创建主窗口，配置预加载脚本、窗口关闭清理和页面加载流程。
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

  // 右键菜单支持
  ipcMain.on("show-context-menu", (event, { isInput }) => {
    const menuTemplate = isInput
      ? [
          { role: "cut" },
          { role: "copy" },
          { role: "paste" },
          { type: "separator" },
          { role: "selectAll" },
        ]
      : [
          { role: "copy" },
          { type: "separator" },
          { role: "selectAll" },
        ];

    const contextMenu = Menu.buildFromTemplate(menuTemplate);
    contextMenu.popup({ window: mainWindow });
  });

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

// 注册渲染进程可调用的 IPC 处理器。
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

  ipcMain.handle("udp:send-broadcast", async (_event, payload) => {
    return mqttService.sendBroadcast(payload);
  });

  ipcMain.handle("udp:start-broadcast-listener", async (_event, payload) => {
    return mqttService.startBroadcastListener(payload);
  });

  ipcMain.handle("udp:stop-broadcast-listener", async () => {
    return mqttService.stopBroadcastListener();
  });

  ipcMain.handle("http:send-request", async (_event, payload) => {
    return mqttService.sendHttpRequest(payload);
  });

  ipcMain.handle("http:save-history", async (_event, history) => {
    return mqttService.saveHttpHistory(history);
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

  ipcMain.handle("lan-scan:start", async (_event, payload) => {
    // 兼容两种调用：早期只传 IP 段字符串，新前端传 { ipRange, enableIcmp, enableTcp, resolveName, ports }。
    if (payload && typeof payload === "object") {
      return mqttService.scanLan(String(payload.ipRange || "").trim(), payload);
    }

    return mqttService.scanLan(String(payload || "").trim());
  });

  ipcMain.handle("lan-scan:load-history", async () => {
    await mqttService.loadLanScanHistory();
    return mqttService.getState();
  });

  ipcMain.handle("lan-scan:stop", async () => {
    return mqttService.stopLanScan();
  });

  ipcMain.handle("lan-scan:ping", async (_event, ip) => {
    return mqttService.pingLanHost(ip);
  });

  ipcMain.handle("lan-scan:check-port", async (_event, ip, port, protocol) => {
    return mqttService.checkPortOpen(ip, port, protocol);
  });

  ipcMain.handle("network:get-connections", async () => {
    return getNetworkConnectionInfo();
  });

  ipcMain.handle("network:locate-process-file", async (_event, payload) => {
    return locateNetworkProcessFile(payload);
  });
}

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    showMainWindowFromBackground();
  });

  app.whenReady().then(async () => {
    await mqttService.loadConfig();
    await mqttService.loadPublishHistory();
    await mqttService.loadHttpHistory();
    // 局域网扫描历史记录按需加载，不在启动时阻塞界面。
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
}

app.on("before-quit", () => {
  if (mqttService.broadcastListener) {
    mqttService.broadcastListener.close();
    mqttService.broadcastListener = null;
    mqttService.isBroadcastListenerRunning = false;
  }
  if (appTray) {
    appTray.destroy();
    appTray = null;
  }
});
