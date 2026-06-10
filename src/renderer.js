const state = {
  isConnected: false,
  isServerRunning: false,
  serverClientCount: 0,
  serverClients: [],
  isServerClientPanelOpen: false,
  selectedServerClientId: "",
  localIp: "未找到",
  configPath: "",
  subscriptions: [],
  logs: [],
  publishHistory: [],
  formattedLogKeys: new Set(),
  filterTopic: "全部",
  filterRegex: "",
  connectionMode: "client",
  publishTab: "compose",
  publishHistoryVisibleCount: 10,
  publishHistorySearch: "",
};

const elements = {
  appShell: document.querySelector(".app-shell"),
  layoutResizer: document.querySelector("#layout-resizer"),
  connectionBadge: document.querySelector("#connection-badge"),
  connectionModeTabs: document.querySelector("#connection-mode-tabs"),
  clientConnectionPanel: document.querySelector("#client-connection-panel"),
  serverConnectionPanel: document.querySelector("#server-connection-panel"),
  connectButton: document.querySelector("#connect-button"),
  serverToggleButton: document.querySelector("#server-toggle-button"),
  serverStatusText: document.querySelector("#server-status-text"),
  serverClientCountButton: document.querySelector("#server-client-count-button"),
  serverClientPanel: document.querySelector("#server-client-panel"),
  serverClientList: document.querySelector("#server-client-list"),
  serverClientDetail: document.querySelector("#server-client-detail"),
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
  publishTabs: document.querySelector("#publish-tabs"),
  publishComposePanel: document.querySelector("#publish-compose-panel"),
  publishHistoryPanel: document.querySelector("#publish-history-panel"),
  publishHistorySearchInput: document.querySelector("#publish-history-search-input"),
  publishHistoryList: document.querySelector("#publish-history-list"),
  publishHistoryLoadMoreBar: document.querySelector("#publish-history-load-more-bar"),
  publishHistoryLoadMoreButton: document.querySelector("#publish-history-load-more-button"),
  toast: document.querySelector("#toast"),
  subscriptionOptions: document.querySelector("#subscription-options"),
};

let toastTimer = null;
let configSyncTimer = null;
let isResizingLayout = false;

const LAYOUT_STORAGE_KEY = "mqttDemo.sidebarWidth";
const MIN_SIDEBAR_WIDTH = 280;
const MAX_SIDEBAR_WIDTH = 620;

function bindEvents() {
  bindLayoutResizeEvents();
  elements.connectButton.addEventListener("click", handleConnectToggle);
  elements.serverToggleButton.addEventListener("click", handleServerToggle);
  elements.serverClientCountButton.addEventListener("click", () => {
    state.isServerClientPanelOpen = !state.isServerClientPanelOpen;
    renderServerClients();
  });
  elements.serverClientList.addEventListener("click", handleServerClientListClick);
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
  elements.publishHistoryList.addEventListener("click", handlePublishHistoryClick);
  elements.publishHistorySearchInput.addEventListener("input", () => {
    state.publishHistorySearch = elements.publishHistorySearchInput.value.trim();
    // 搜索后从第一页重新展示，避免之前“加载更多”的偏移让结果看起来缺失。
    state.publishHistoryVisibleCount = 10;
    renderPublishHistory();
  });
  elements.publishHistoryLoadMoreButton.addEventListener("click", handlePublishHistoryLoadMore);

  elements.publishTabs.querySelectorAll("[data-publish-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.publishTab = button.dataset.publishTab;
      renderPublishTabs();
    });
  });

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

function bindLayoutResizeEvents() {
  restoreSidebarWidth();

  elements.layoutResizer.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(max-width: 1024px)").matches) {
      return;
    }

    event.preventDefault();
    isResizingLayout = true;
    elements.layoutResizer.classList.add("dragging");
    document.body.classList.add("is-resizing-layout");
    elements.layoutResizer.setPointerCapture(event.pointerId);
  });

  elements.layoutResizer.addEventListener("pointermove", (event) => {
    if (!isResizingLayout) {
      return;
    }

    updateSidebarWidthFromClientX(event.clientX);
  });

  elements.layoutResizer.addEventListener("pointerup", (event) => {
    if (!isResizingLayout) {
      return;
    }

    stopLayoutResize();
    elements.layoutResizer.releasePointerCapture(event.pointerId);
    localStorage.setItem(LAYOUT_STORAGE_KEY, String(getCurrentSidebarWidth()));
  });

  elements.layoutResizer.addEventListener("pointercancel", stopLayoutResize);
  elements.layoutResizer.addEventListener("lostpointercapture", stopLayoutResize);

  elements.layoutResizer.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    const nextWidth = clampSidebarWidth(getCurrentSidebarWidth() + direction * 20);
    setSidebarWidth(nextWidth);
    localStorage.setItem(LAYOUT_STORAGE_KEY, String(nextWidth));
  });
}

function stopLayoutResize() {
  isResizingLayout = false;
  elements.layoutResizer.classList.remove("dragging");
  document.body.classList.remove("is-resizing-layout");
}

function restoreSidebarWidth() {
  const savedWidth = Number.parseInt(localStorage.getItem(LAYOUT_STORAGE_KEY) || "", 10);
  if (Number.isNaN(savedWidth)) {
    return;
  }

  setSidebarWidth(clampSidebarWidth(savedWidth));
}

function updateSidebarWidthFromClientX(clientX) {
  const shellRect = elements.appShell.getBoundingClientRect();
  const nextWidth = clampSidebarWidth(clientX - shellRect.left);
  setSidebarWidth(nextWidth);
}

function setSidebarWidth(width) {
  document.documentElement.style.setProperty("--sidebar-width", `${width}px`);
}

function getCurrentSidebarWidth() {
  const currentWidth = Number.parseInt(
    getComputedStyle(document.documentElement).getPropertyValue("--sidebar-width"),
    10
  );
  return Number.isNaN(currentWidth) ? 360 : currentWidth;
}

function clampSidebarWidth(width) {
  const shellWidth = elements.appShell.getBoundingClientRect().width;
  const maxByViewport = Math.max(MIN_SIDEBAR_WIDTH, shellWidth - 520);
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), Math.min(MAX_SIDEBAR_WIDTH, maxByViewport));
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

  // 所有初始化完成后隐藏启动动画
  const startupOverlay = document.getElementById("startup-overlay");
  if (startupOverlay) {
    startupOverlay.classList.add("hidden");
    // 动画完全消失后从 DOM 中移除
    setTimeout(() => {
      startupOverlay.remove();
    }, 500);
  }
}

function applyState(nextState) {
  state.isConnected = Boolean(nextState.isConnected);
  state.isServerRunning = Boolean(nextState.isServerRunning);
  state.serverClients = Array.isArray(nextState.serverClients) ? nextState.serverClients : [];
  state.serverClientCount = Number(nextState.serverClientCount ?? state.serverClients.length) || 0;
  state.publishHistory = Array.isArray(nextState.publishHistory) ? nextState.publishHistory : [];
  state.publishHistoryVisibleCount = Math.min(
    Math.max(state.publishHistoryVisibleCount, 10),
    Math.max(state.publishHistory.length, 10)
  );
  if (!state.serverClients.some((client) => client.id === state.selectedServerClientId)) {
    state.selectedServerClientId = "";
  }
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
  renderServerClients();
  renderConnectionMode();
  renderSubscriptions();
  renderFilterTopics();
  renderPublishTopics();
  renderPublishTabs();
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
  elements.serverClientCountButton.textContent = `当前客户端连接数：${state.serverClientCount}`;
  elements.serverClientCountButton.disabled = !state.isServerRunning;
  renderConnectionBadge();
}

function renderServerClients() {
  elements.serverClientPanel.hidden = !state.isServerClientPanelOpen;

  if (!state.isServerClientPanelOpen) {
    return;
  }

  if (!state.isServerRunning) {
    elements.serverClientList.innerHTML = '<div class="server-client-empty">服务端未启动</div>';
    elements.serverClientDetail.hidden = true;
    elements.serverClientDetail.innerHTML = "";
    return;
  }

  if (!state.serverClients.length) {
    elements.serverClientList.innerHTML = '<div class="server-client-empty">暂无客户端连接</div>';
    elements.serverClientDetail.hidden = true;
    elements.serverClientDetail.innerHTML = "";
    return;
  }

  elements.serverClientList.innerHTML = state.serverClients
    .map((client) => {
      const address = [client.remoteAddress, client.remotePort].filter(Boolean).join(":") || "地址未知";
      const isSelected = client.id === state.selectedServerClientId;
      const durationSeconds = getServerClientDurationSeconds(client);

      return `
        <button type="button" class="server-client-item${isSelected ? " active" : ""}" data-client-id="${escapeHtml(client.id)}">
          <span class="server-client-id" title="${escapeHtml(client.id)}">${escapeHtml(client.id)}</span>
          <span class="server-client-meta">${escapeHtml(address)} · ${formatDuration(durationSeconds)}</span>
        </button>
      `;
    })
    .join("");

  const selectedClient = state.serverClients.find((client) => client.id === state.selectedServerClientId);
  if (!selectedClient) {
    elements.serverClientDetail.hidden = true;
    elements.serverClientDetail.innerHTML = "";
    return;
  }

  elements.serverClientDetail.hidden = false;
  elements.serverClientDetail.innerHTML = renderServerClientDetail(selectedClient);
}

function renderServerClientDetail(client) {
  const subscriptions = Array.isArray(client.subscriptions) ? client.subscriptions : [];
  const durationSeconds = getServerClientDurationSeconds(client);
  const subscriptionHtml = subscriptions.length
    ? subscriptions
        .map((subscription) => `
          <li>
            <span title="${escapeHtml(subscription.topic)}">${escapeHtml(subscription.topic)}</span>
            <strong>QoS ${escapeHtml(subscription.qos ?? 0)}</strong>
          </li>
        `)
        .join("")
    : '<li class="server-client-subscription-empty">暂无订阅主题</li>';

  return `
    <div class="server-client-detail-header">
      <strong title="${escapeHtml(client.id)}">${escapeHtml(client.id)}</strong>
      <span>${escapeHtml(getMqttVersionName(client.protocolVersion))}</span>
    </div>
    <dl class="server-client-detail-grid">
      <div>
        <dt>远端地址</dt>
        <dd>${escapeHtml([client.remoteAddress, client.remotePort].filter(Boolean).join(":") || "未知")}</dd>
      </div>
      <div>
        <dt>连接时间</dt>
        <dd>${escapeHtml(formatDateTime(client.connectedAt))}</dd>
      </div>
      <div>
        <dt>在线时长</dt>
        <dd>${escapeHtml(formatDuration(durationSeconds))}</dd>
      </div>
      <div>
        <dt>Clean Session</dt>
        <dd>${client.clean ? "是" : "否"}</dd>
      </div>
    </dl>
    <div class="server-client-subscriptions">
      <div class="server-client-subscriptions-title">订阅主题（${subscriptions.length}）</div>
      <ul>${subscriptionHtml}</ul>
    </div>
  `;
}

function getServerClientDurationSeconds(client) {
  const connectedAtMs = new Date(client?.connectedAt).getTime();
  if (Number.isNaN(connectedAtMs)) {
    return Number(client?.durationSeconds) || 0;
  }

  return Math.max(0, Math.floor((Date.now() - connectedAtMs) / 1000));
}

function handleServerClientListClick(event) {
  const button = event.target.closest(".server-client-item");
  if (!button) {
    return;
  }

  const clientId = button.dataset.clientId || "";
  // 再次点击同一个客户端时收起详情，便于快速回到只看列表的状态。
  state.selectedServerClientId = state.selectedServerClientId === clientId ? "" : clientId;
  renderServerClients();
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

function renderPublishTabs() {
  elements.publishTabs.querySelectorAll("[data-publish-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.publishTab === state.publishTab);
  });

  elements.publishComposePanel.classList.toggle("active", state.publishTab === "compose");
  elements.publishHistoryPanel.classList.toggle("active", state.publishTab === "history");
  renderPublishHistory();
}

function renderPublishHistory() {
  if (state.publishTab !== "history") {
    return;
  }

  if (!state.publishHistory.length) {
    elements.publishHistoryList.innerHTML = '<div class="log-empty publish-history-empty">暂无历史发布消息</div>';
    elements.publishHistoryLoadMoreBar.hidden = true;
    return;
  }

  const filteredHistory = getFilteredPublishHistory();

  if (!filteredHistory.length) {
    elements.publishHistoryList.innerHTML = '<div class="log-empty publish-history-empty">暂无匹配历史命令</div>';
    elements.publishHistoryLoadMoreBar.hidden = true;
    return;
  }

  const visibleHistory = filteredHistory.slice(0, state.publishHistoryVisibleCount);
  const hasMoreHistory = state.publishHistoryVisibleCount < filteredHistory.length;

  elements.publishHistoryList.innerHTML = visibleHistory
    .map(({ item, originalIndex }) => {
      const timeText = new Date(item.time).toLocaleString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(item.topic);
      const messageTypeText = getMessageTypeName(item.messageType);

      return `
        <article class="publish-history-item" style="--topic-color:${topicColor}">
          <div class="publish-history-actions">
            <button type="button" class="publish-history-resend-button" data-history-index="${originalIndex}">再次发送</button>
            <button type="button" class="publish-history-edit-button" data-history-index="${originalIndex}">再次编辑</button>
          </div>
          <div class="publish-history-content">
            <div class="publish-history-meta">
              <span title="${escapeHtml(item.topic)}">${escapeHtml(item.topic)}</span>
              <span>${escapeHtml(messageTypeText)} · ${escapeHtml(timeText)}</span>
            </div>
            <pre class="log-message publish-history-message">${escapeHtml(item.message ?? "")}</pre>
          </div>
        </article>
      `;
    })
    .join("");

  elements.publishHistoryLoadMoreBar.hidden = !hasMoreHistory;
  elements.publishHistoryLoadMoreButton.textContent = hasMoreHistory
    ? `下拉加载更多（${Math.min(10, filteredHistory.length - state.publishHistoryVisibleCount)} 条）`
    : "已加载全部";
}

function getFilteredPublishHistory() {
  const historySearchMatcher = getPublishHistorySearchMatcher();

  return state.publishHistory
    .map((item, originalIndex) => ({ item, originalIndex }))
    .filter(({ item }) => {
      if (!historySearchMatcher) {
        return true;
      }

      const searchableText = [
        item.topic,
        item.message,
        getMessageTypeName(item.messageType),
      ]
        .map((value) => String(value ?? ""))
        .join("\n");

      return historySearchMatcher(searchableText);
    });
}

function getPublishHistorySearchMatcher() {
  const keyword = state.publishHistorySearch;

  if (!keyword) {
    return null;
  }

  try {
    const regex = new RegExp(keyword, "i");
    return (text) => regex.test(text);
  } catch {
    // 输入未闭合括号等无效正则时，回退到普通模糊搜索，避免搜索框一输入特殊字符就完全不可用。
    const lowerKeyword = keyword.toLowerCase();
    return (text) => text.toLowerCase().includes(lowerKeyword);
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
      const clientId = item.clientId || "未知";
      const clientIp = item.clientIp || "未知";
      const logKey = getLogKey(item, originalIndex);
      const isFormatted = state.formattedLogKeys.has(logKey);
      const actionButtons = item.topic === "系统"
        ? ""
        : `
          <div class="log-action-buttons">
            <button type="button" class="log-edit-button" data-log-index="${originalIndex}">再次编辑</button>
            <button type="button" class="log-resend-button" data-log-index="${originalIndex}">再次发送</button>
            <button type="button" class="log-format-button" data-log-index="${originalIndex}">${isFormatted ? "显示文本" : "格式化"}</button>
          </div>
        `;
      const messageDisplay = isFormatted ? formatLogMessage(item.message) : {
        html: escapeHtml(item.message ?? ""),
        isJson: false,
      };

      return `
        <article class="${itemClass}" style="--topic-color:${topicColor}">
          <div class="log-meta">
            <span>[${timeText}] [${direction}] [${escapeHtml(item.topic)}]/[Client ID: ${escapeHtml(clientId)}] [IP: ${escapeHtml(clientIp)}]</span>
            <span>${escapeHtml(topicColor.toUpperCase())}</span>
          </div>
          <div class="log-body">
            <pre class="log-message${messageDisplay.isJson ? " json" : ""}">${messageDisplay.html}</pre>
            ${actionButtons}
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
  const formatButton = event.target.closest(".log-format-button");
  if (formatButton) {
    toggleLogFormat(Number(formatButton.dataset.logIndex));
    return;
  }

  const editButton = event.target.closest(".log-edit-button");
  if (editButton) {
    editLogItemByIndex(Number(editButton.dataset.logIndex));
    return;
  }

  const button = event.target.closest(".log-resend-button");
  if (!button) {
    return;
  }

  await resendLogItemByIndex(Number(button.dataset.logIndex), button);
}

function toggleLogFormat(logIndex) {
  const logItem = state.logs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  const logKey = getLogKey(logItem, logIndex);
  if (state.formattedLogKeys.has(logKey)) {
    state.formattedLogKeys.delete(logKey);
    renderLogs();
    return;
  }

  if (!canFormatAsJson(logItem.message)) {
    showToast("当前消息不是有效 JSON，无法格式化", true);
    return;
  }

  state.formattedLogKeys.add(logKey);
  renderLogs();
}

async function handlePublishHistoryClick(event) {
  const editButton = event.target.closest(".publish-history-edit-button");
  if (editButton) {
    editPublishHistoryByIndex(Number(editButton.dataset.historyIndex));
    return;
  }

  const resendButton = event.target.closest(".publish-history-resend-button");
  if (!resendButton) {
    return;
  }

  await resendPublishHistoryByIndex(Number(resendButton.dataset.historyIndex), resendButton);
}

function handlePublishHistoryLoadMore() {
  const filteredHistoryCount = getFilteredPublishHistory().length;
  state.publishHistoryVisibleCount = Math.min(
    state.publishHistoryVisibleCount + 10,
    filteredHistoryCount
  );
  renderPublishHistory();
  elements.publishHistoryList.scrollTop = elements.publishHistoryList.scrollHeight;
}

async function resendLogItemByIndex(logIndex, button) {
  const logItem = state.logs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  await resendPublishItem(logItem, button);
}

function editLogItemByIndex(logIndex) {
  const logItem = state.logs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  editPublishItem(logItem);
}

async function resendPublishHistoryByIndex(historyIndex, button) {
  const historyItem = state.publishHistory[historyIndex];
  if (!historyItem) {
    showToast("历史发布已变化，请重新选择消息", true);
    return;
  }

  await resendPublishItem(historyItem, button);
}

function editPublishHistoryByIndex(historyIndex) {
  const historyItem = state.publishHistory[historyIndex];
  if (!historyItem) {
    showToast("历史发布已变化，请重新选择消息", true);
    return;
  }

  editPublishItem(historyItem);
}

async function resendPublishItem(item, button) {
  try {
    button.disabled = true;
    // 历史发布和日志重发共用相同字段，避免不同入口对二进制载荷的处理不一致。
    await window.mqttApi.publish({
      topic: item.topic,
      messageType: Number(item.messageType) || 0,
      message: item.message,
    });
    showToast("消息已再次发送");
  } catch (error) {
    showToast(error.message || "再次发送失败", true);
  } finally {
    button.disabled = false;
  }
}

function editPublishItem(item) {
  // 复用日志里保存的发送类型，避免 Base64/十六进制消息回填后类型丢失。
  elements.publishTopicInput.value = item.topic;
  elements.publishTypeSelect.value = String(Number(item.messageType) || 0);
  elements.publishMessageInput.value = String(item.message ?? "");
  state.publishTab = "compose";
  renderPublishTabs();
  elements.publishMessageInput.focus();
  showToast("已填入消息发布区域");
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

function canFormatAsJson(message) {
  const text = String(message ?? "").trim();
  if ((!text.startsWith("{") || !text.endsWith("}")) && (!text.startsWith("[") || !text.endsWith("]"))) {
    return false;
  }

  try {
    const parsed = JSON.parse(text);
    return Boolean(parsed && typeof parsed === "object");
  } catch {
    return false;
  }
}

function getLogKey(item, fallbackIndex) {
  return [
    item.time || fallbackIndex,
    item.topic || "",
    item.isSent ? "sent" : "received",
    item.messageType ?? "",
    item.message ?? "",
  ].join("|");
}

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds) || 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}小时${minutes}分`;
  }

  if (minutes > 0) {
    return `${minutes}分${remainingSeconds}秒`;
  }

  return `${remainingSeconds}秒`;
}

function formatDateTime(value) {
  if (!value) {
    return "未知";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "未知";
  }

  return date.toLocaleString("zh-CN", {
    hour12: false,
  });
}

function getMqttVersionName(version) {
  const normalized = Number(version);
  if (normalized === 3) {
    return "MQTT 3.1";
  }
  if (normalized === 4) {
    return "MQTT 3.1.1";
  }
  if (normalized === 5) {
    return "MQTT 5.0";
  }
  return version ? `MQTT v${version}` : "协议未知";
}

function getMessageTypeName(messageType) {
  const names = {
    0: "UTF-8 文本",
    1: "JSON 文本",
    2: "原始字符串",
    3: "Base64",
    4: "十六进制",
  };

  return names[Number(messageType) || 0] || "未知类型";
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
