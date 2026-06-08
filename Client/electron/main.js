const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const fsPromises = require("fs/promises");
const os = require("os");
const net = require("net");
const { Aedes } = require("aedes");
const mqtt = require("mqtt");

const DEFAULT_CONFIG = {
  server: "localhost",
  port: 1883,
  serverListenPort: 1883,
  serverUsername: "",
  serverPassword: "",
  username: "",
  password: "",
  clientId: "",
  subscriptions: [],
};

class MqttService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.broker = null;
    this.brokerServer = null;
    this.isServerRunning = false;
    this.config = { ...DEFAULT_CONFIG };
    this.mainWindow = null;
    this.isManualDisconnect = false;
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

  async updateConfig(partialConfig) {
    this.config = {
      ...this.config,
      ...partialConfig,
      port: Number(partialConfig.port ?? this.config.port) || 1883,
      serverListenPort: Number(partialConfig.serverListenPort ?? this.config.serverListenPort) || 1883,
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

  getState() {
    return {
      config: {
        ...this.config,
        subscriptions: [...this.config.subscriptions],
      },
      isConnected: this.isConnected,
      isServerRunning: this.isServerRunning,
      localIp: getLocalIPv4(),
      configPath: this.getConfigPath(),
    };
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
    });
  }

  pushLog({ topic, message, isSent, messageType = 0 }) {
    this.sendToRenderer("mqtt:log", {
      time: new Date().toISOString(),
      topic,
      message,
      isSent,
      messageType,
    });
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

    this.pushLog({
      topic,
      message: content,
      isSent: true,
      // 发送日志保留类型，前端“再次发送”才能按原载荷格式复用。
      messageType,
    });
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
    const brokerServer = net.createServer(broker.handle);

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
      this.pushSystemLog(`[服务端] 客户端已连接: ${client?.id || "unknown"}`);
    });

    broker.on("clientDisconnect", (client) => {
      this.pushSystemLog(`[服务端] 客户端已断开: ${client?.id || "unknown"}`);
    });

    broker.on("publish", (packet, client) => {
      if (!client || !packet?.topic || packet.topic.startsWith("$SYS")) {
        return;
      }

      this.pushLog({
        topic: packet.topic,
        message: packet.payload ? packet.payload.toString("utf8") : "",
        isSent: false,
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
    this.isServerRunning = true;
    this.emitState();
    this.pushSystemLog(`[服务端] 已启动，监听端口: ${listenPort}${this.config.serverUsername || this.config.serverPassword ? "，已启用用户名密码认证" : ""}`);
    return this.getState();
  }

  async stopServer() {
    const currentServer = this.brokerServer;
    const currentBroker = this.broker;

    this.brokerServer = null;
    this.broker = null;

    if (!currentServer || !currentBroker) {
      this.isServerRunning = false;
      this.emitState();
      return this.getState();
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

function getLocalIPv4() {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && !entry.internal) {
        return entry.address;
      }
    }
  }
  return "未找到";
}

function getAppIconPath() {
  // 打包图标统一使用 build-assets/app-icon.ico。
  // 之前窗口图标指向 app.ico，但 package.json 的 files 没有把 app.ico 打进 asar，
  // 导致打包后的窗口/任务栏图标可能继续显示 Electron 默认图标或旧缓存。
  return path.join(__dirname, "..", "build-assets", "app-icon.ico");
}

const mqttService = new MqttService();

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 1190,
    minWidth: 1180,
    minHeight: 1190,
    backgroundColor: "#f4efe7",
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mqttService.setMainWindow(mainWindow);
  mainWindow.setMenuBarVisibility(false);

  const htmlPath = path.resolve(__dirname, "..", "src", "index.html");

  mainWindow.loadFile(htmlPath).catch(error => {
    console.error("Failed to load HTML:", error);
  });

  // 默认以普通窗口居中显示，避免启动后直接全屏。
  mainWindow.center();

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
}

app.whenReady().then(async () => {
  await mqttService.loadConfig();
  registerIpcHandlers();
  createMainWindow();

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
