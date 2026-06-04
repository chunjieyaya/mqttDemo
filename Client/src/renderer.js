const state = {
  isConnected: false,
  isServerRunning: false,
  localIp: "未找到",
  configPath: "",
  subscriptions: [],
  logs: [],
  filterTopic: "全部",
  filterRegex: "",
  connectionMode: "client",
};

const elements = {
  connectionBadge: document.querySelector("#connection-badge"),
  connectionModeTabs: document.querySelector("#connection-mode-tabs"),
  clientConnectionPanel: document.querySelector("#client-connection-panel"),
  serverConnectionPanel: document.querySelector("#server-connection-panel"),
  connectButton: document.querySelector("#connect-button"),
  serverToggleButton: document.querySelector("#server-toggle-button"),
  serverStatusText: document.querySelector("#server-status-text"),
  configPath: document.querySelector("#config-path"),
  localIpInput: document.querySelector("#local-ip-input"),
  serverLocalIpInput: document.querySelector("#server-local-ip-input"),
  serverInput: document.querySelector("#server-input"),
  portInput: document.querySelector("#port-input"),
  serverListenPortInput: document.querySelector("#server-listen-port-input"),
  serverUsernameInput: document.querySelector("#server-username-input"),
  serverPasswordInput: document.querySelector("#server-password-input"),
  usernameInput: document.querySelector("#username-input"),
  passwordInput: document.querySelector("#password-input"),
  clientIdInput: document.querySelector("#client-id-input"),
  subscriptionInput: document.querySelector("#subscription-input"),
  addSubscriptionButton: document.querySelector("#add-subscription-button"),
  subscriptionList: document.querySelector("#subscription-list"),
  subscriptionCount: document.querySelector("#subscription-count"),
  filterTopicSelect: document.querySelector("#filter-topic-select"),
  filterRegexInput: document.querySelector("#filter-regex-input"),
  filterHint: document.querySelector("#filter-hint"),
  logList: document.querySelector("#log-list"),
  logCount: document.querySelector("#log-count"),
  autoScrollCheckbox: document.querySelector("#auto-scroll-checkbox"),
  clearLogsButton: document.querySelector("#clear-logs-button"),
  publishTopicInput: document.querySelector("#publish-topic-input"),
  publishTypeSelect: document.querySelector("#publish-type-select"),
  publishMessageInput: document.querySelector("#publish-message-input"),
  publishButton: document.querySelector("#publish-button"),
  toast: document.querySelector("#toast"),
  subscriptionOptions: document.querySelector("#subscription-options"),
};

let toastTimer = null;
let configSyncTimer = null;

function bindEvents() {
  elements.connectButton.addEventListener("click", handleConnectToggle);
  elements.serverToggleButton.addEventListener("click", handleServerToggle);
  elements.addSubscriptionButton.addEventListener("click", handleAddSubscription);
  elements.subscriptionInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddSubscription();
    }
  });

  elements.filterTopicSelect.addEventListener("change", () => {
    state.filterTopic = elements.filterTopicSelect.value;
    renderLogs();
  });

  elements.filterRegexInput.addEventListener("input", () => {
    state.filterRegex = elements.filterRegexInput.value.trim();
    renderLogs();
  });

  elements.clearLogsButton.addEventListener("click", () => {
    state.logs = [];
    renderLogs();
    showToast("日志已清空");
  });

  elements.connectionModeTabs.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.connectionMode = button.dataset.mode;
      renderConnectionMode();
    });
  });

  elements.publishButton.addEventListener("click", handlePublish);
  elements.logList.addEventListener("click", handleLogListClick);

  [
    elements.serverInput,
    elements.portInput,
    elements.serverListenPortInput,
    elements.serverUsernameInput,
    elements.serverPasswordInput,
    elements.usernameInput,
    elements.passwordInput,
    elements.clientIdInput,
  ].forEach((input) => {
    input.addEventListener("input", scheduleConfigSync);
  });
}

async function bootstrap() {
  bindEvents();

  window.mqttApi.onStateChange((payload) => {
    applyState(payload);
    renderAll();
  });

  window.mqttApi.onLog((payload) => {
    state.logs.unshift(payload);
    renderLogs();
  });

  const initialState = await window.mqttApi.getInitialState();
  applyState(initialState);
  if (!initialState.config?.clientId) {
    await window.mqttApi.updateConfig(getConnectionPayload());
  }
  renderAll();
}

function applyState(nextState) {
  state.isConnected = Boolean(nextState.isConnected);
  state.isServerRunning = Boolean(nextState.isServerRunning);
  state.localIp = nextState.localIp || "未找到";
  state.configPath = nextState.configPath || "";
  state.subscriptions = [...(nextState.config?.subscriptions || [])];
  const clientId = nextState.config?.clientId || createDefaultClientId();

  elements.serverInput.value = nextState.config?.server || "";
  elements.portInput.value = String(nextState.config?.port || 1883);
  elements.serverListenPortInput.value = String(nextState.config?.serverListenPort || 1883);
  elements.serverUsernameInput.value = nextState.config?.serverUsername || "";
  elements.serverPasswordInput.value = nextState.config?.serverPassword || "";
  elements.usernameInput.value = nextState.config?.username || "";
  elements.passwordInput.value = nextState.config?.password || "";
  elements.clientIdInput.value = clientId;
}

function renderAll() {
  renderConnectionState();
  renderConnectionMode();
  renderSubscriptions();
  renderFilterTopics();
  renderPublishTopics();
  renderLogs();
}

function renderConnectionState() {
  elements.localIpInput.value = state.localIp;
  elements.serverLocalIpInput.value = state.localIp;
  elements.configPath.textContent = state.configPath ? `配置文件：${state.configPath}` : "";
  elements.connectButton.textContent = state.isConnected ? "断开连接" : "连接";
  elements.serverToggleButton.textContent = state.isServerRunning ? "停止服务器" : "启动服务器";
  elements.serverToggleButton.className = state.isServerRunning ? "ghost-button" : "secondary-button";
  elements.serverStatusText.textContent = state.isServerRunning
    ? `服务端已启动：${state.localIp}:${elements.serverListenPortInput.value || "1883"}${isServerAuthEnabled() ? "，已启用认证" : ""}`
    : "服务端未启动";
  renderConnectionBadge();
}

function renderConnectionMode() {
  elements.connectionModeTabs.querySelectorAll("[data-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.connectionMode);
  });

  elements.clientConnectionPanel.classList.toggle("active", state.connectionMode === "client");
  elements.serverConnectionPanel.classList.toggle("active", state.connectionMode === "server");
  renderConnectionBadge();
}

function renderConnectionBadge() {
  const isClientMode = state.connectionMode === "client";
  const isActive = isClientMode ? state.isConnected : state.isServerRunning;

  elements.connectionBadge.textContent = isClientMode
    ? (state.isConnected ? "已连接" : "未连接")
    : (state.isServerRunning ? "运行中" : "未启动");
  elements.connectionBadge.classList.toggle("connected", isActive);
  elements.connectionBadge.classList.toggle("disconnected", !isActive);
}

function renderSubscriptions() {
  elements.subscriptionCount.textContent = String(state.subscriptions.length);

  if (state.subscriptions.length === 0) {
    elements.subscriptionList.innerHTML = '<div class="log-empty">暂时没有订阅主题</div>';
    return;
  }

  elements.subscriptionList.innerHTML = state.subscriptions
    .map(
      (topic) => `
        <div class="subscription-item">
          <strong title="${escapeHtml(topic)}">${escapeHtml(topic)}</strong>
          <button type="button" data-topic="${escapeHtml(topic)}">删除</button>
        </div>
      `
    )
    .join("");

  elements.subscriptionList.querySelectorAll("button[data-topic]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await window.mqttApi.removeSubscription(button.dataset.topic);
        showToast("订阅已删除");
      } catch (error) {
        showToast(error.message || "删除订阅失败", true);
      }
    });
  });
}

function renderFilterTopics() {
  const topics = ["全部", ...state.subscriptions];
  const currentValue = topics.includes(state.filterTopic) ? state.filterTopic : "全部";
  state.filterTopic = currentValue;

  elements.filterTopicSelect.innerHTML = topics
    .map((topic) => `<option value="${escapeHtml(topic)}">${escapeHtml(topic)}</option>`)
    .join("");
  elements.filterTopicSelect.value = currentValue;
}

function renderPublishTopics() {
  const options = state.subscriptions
    .map((topic) => `<option value="${escapeHtml(topic)}"></option>`)
    .join("");

  elements.subscriptionOptions.innerHTML = options;

  if (!elements.publishTopicInput.value && state.subscriptions[0]) {
    elements.publishTopicInput.value = state.subscriptions[0];
  }
}

function renderLogs() {
  const filteredLogs = getFilteredLogs();
  elements.logCount.textContent = String(filteredLogs.length);

  if (!filteredLogs.length) {
    elements.logList.innerHTML = '<div class="log-empty">暂无匹配日志</div>';
    return;
  }

  elements.logList.innerHTML = filteredLogs
    .map((item) => {
      const originalIndex = state.logs.indexOf(item);
      const timeText = new Date(item.time).toLocaleTimeString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(item.topic);
      const itemClass = item.topic === "系统" ? "log-item system" : item.isSent ? "log-item sent" : "log-item";
      const direction = item.isSent ? "发送" : "接收";
      const resendButton = item.topic === "系统"
        ? ""
        : `<button type="button" class="log-resend-button" data-log-index="${originalIndex}">再次发送</button>`;
      const formattedMessage = formatLogMessage(item.message);

      return `
        <article class="${itemClass}" style="--topic-color:${topicColor}">
          <div class="log-meta">
            <span>[${timeText}] [${direction}] [${escapeHtml(item.topic)}]</span>
            <span>${escapeHtml(topicColor.toUpperCase())}</span>
          </div>
          <div class="log-body">
            <pre class="log-message${formattedMessage.isJson ? " json" : ""}">${formattedMessage.html}</pre>
            ${resendButton}
          </div>
        </article>
      `;
    })
    .join("");

  // 自动滚动到顶部（新消息显示在最前面）
  if (elements.autoScrollCheckbox.checked && filteredLogs.length > 0) {
    elements.logList.scrollTop = 0;
  }
}

function getFilteredLogs() {
  const patterns = state.filterRegex
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
  const validPatterns = [];
  let hasInvalidPattern = false;

  patterns.forEach((pattern) => {
    try {
      validPatterns.push(new RegExp(pattern));
    } catch {
      hasInvalidPattern = true;
    }
  });

  if (!patterns.length) {
    elements.filterHint.textContent = "留空时显示全部消息。";
  } else {
    elements.filterHint.textContent = hasInvalidPattern
      ? "正则里存在无效表达式，已自动忽略。"
      : `当前启用 ${validPatterns.length} 条正则过滤。`;
  }

  return state.logs.filter((item) => {
    if (state.filterTopic !== "全部" && item.topic !== state.filterTopic) {
      return false;
    }

    if (!validPatterns.length) {
      return true;
    }

    return validPatterns.some((regex) => regex.test(item.message) || regex.test(item.topic));
  });
}

async function handleLogListClick(event) {
  const button = event.target.closest(".log-resend-button");
  if (!button) {
    return;
  }

  const logItem = state.logs[Number(button.dataset.logIndex)];
  if (!logItem) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  try {
    button.disabled = true;
    // 发送日志会记录原数据类型，避免 Base64/十六进制重发时被误当成普通文本。
    await window.mqttApi.publish({
      topic: logItem.topic,
      messageType: Number(logItem.messageType) || 0,
      message: logItem.message,
    });
    showToast("消息已再次发送");
  } catch (error) {
    showToast(error.message || "再次发送失败", true);
  } finally {
    button.disabled = false;
  }
}

async function handleConnectToggle() {
  try {
    elements.connectButton.disabled = true;

    if (state.isConnected) {
      await window.mqttApi.disconnect();
      showToast("连接已断开");
      return;
    }

    await window.mqttApi.connect(getConnectionPayload());
    showToast("连接成功");
  } catch (error) {
    showToast(error.message || "连接操作失败", true);
  } finally {
    elements.connectButton.disabled = false;
  }
}

async function handleServerToggle() {
  try {
    elements.serverToggleButton.disabled = true;

    if (state.isServerRunning) {
      await window.mqttApi.stopServer();
      showToast("MQTT 服务器已停止");
      return;
    }

    await window.mqttApi.startServer({
      serverListenPort: Number(elements.serverListenPortInput.value) || 1883,
      serverUsername: elements.serverUsernameInput.value.trim(),
      serverPassword: elements.serverPasswordInput.value,
    });
    showToast("MQTT 服务器已启动");
  } catch (error) {
    showToast(error.message || "服务端操作失败", true);
  } finally {
    elements.serverToggleButton.disabled = false;
  }
}

async function handleAddSubscription() {
  const topic = elements.subscriptionInput.value.trim();
  if (!topic) {
    showToast("请输入订阅主题", true);
    return;
  }

  try {
    elements.addSubscriptionButton.disabled = true;
    await window.mqttApi.addSubscription(topic);
    elements.subscriptionInput.value = "";
    showToast("订阅已添加");
  } catch (error) {
    showToast(error.message || "添加订阅失败", true);
  } finally {
    elements.addSubscriptionButton.disabled = false;
  }
}

async function handlePublish() {
  try {
    elements.publishButton.disabled = true;
    await window.mqttApi.publish({
      topic: elements.publishTopicInput.value.trim(),
      messageType: Number(elements.publishTypeSelect.value),
      message: elements.publishMessageInput.value,
    });
    showToast("消息已发送");
  } catch (error) {
    showToast(error.message || "发送失败", true);
  } finally {
    elements.publishButton.disabled = false;
  }
}

function getConnectionPayload() {
  return {
    server: elements.serverInput.value.trim(),
    port: Number(elements.portInput.value) || 1883,
    serverListenPort: Number(elements.serverListenPortInput.value) || 1883,
    serverUsername: elements.serverUsernameInput.value.trim(),
    serverPassword: elements.serverPasswordInput.value,
    username: elements.usernameInput.value.trim(),
    password: elements.passwordInput.value,
    clientId: elements.clientIdInput.value.trim() || createDefaultClientId(),
    subscriptions: [...state.subscriptions],
  };
}

function isServerAuthEnabled() {
  return Boolean(elements.serverUsernameInput.value.trim() || elements.serverPasswordInput.value);
}

function scheduleConfigSync() {
  clearTimeout(configSyncTimer);
  configSyncTimer = setTimeout(async () => {
    try {
      await window.mqttApi.updateConfig(getConnectionPayload());
    } catch (error) {
      showToast(error.message || "保存配置失败", true);
    }
  }, 300);
}

function getTopicColor(topic) {
  const palette = [
    "#b14623",
    "#0f766e",
    "#2563eb",
    "#7c3aed",
    "#0f766e",
    "#c2410c",
    "#9f1239",
    "#15803d",
    "#1d4ed8",
    "#7c2d12",
  ];

  let hash = 0;
  for (let index = 0; index < topic.length; index += 1) {
    hash = topic.charCodeAt(index) + ((hash << 5) - hash);
  }

  return palette[Math.abs(hash) % palette.length];
}

function formatLogMessage(message) {
  const text = String(message ?? "");
  const trimmed = text.trim();
  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") {
        return {
          html: escapeHtml(JSON.stringify(parsed, null, 2)),
          isJson: true,
        };
      }
    } catch {
      // 非法 JSON 保持原样显示，避免误判后影响原始消息内容。
    }
  }

  return {
    html: escapeHtml(text),
    isJson: false,
  };
}

function createDefaultClientId() {
  if (window.crypto?.randomUUID) {
    return `mqtt_${window.crypto.randomUUID().replaceAll("-", "")}`;
  }

  return `mqtt_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
}

function showToast(message, isError = false) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.style.background = isError ? "rgba(157, 43, 43, 0.92)" : "rgba(30, 22, 15, 0.88)";
  elements.toast.classList.add("show");
  toastTimer = setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2200);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

bootstrap().catch((error) => {
  showToast(error.message || "应用初始化失败", true);
});
