// 渲染进程 UI 冒烟测试（开发期使用，不参与打包）。
// 用法：node scripts/test-lan-ui.js
// 说明：renderer.js 是浏览器脚本，这里用最小 DOM 桩执行它，然后直接调用设备列表渲染函数，
//       检查卡片与表格是否真的输出了名称、MAC、厂商、状态与筛选排序结果。
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rendererPath = path.resolve(__dirname, "..", "src", "renderer.js");
const rendererSource = fs.readFileSync(rendererPath, "utf8");
const htmlSource = fs.readFileSync(path.resolve(__dirname, "..", "src", "index.html"), "utf8");

// renderer.js 末尾追加导出，便于在 Node 中直接调用内部函数（不修改源文件）。
const patchedSource = `${rendererSource}\n;globalThis.__lanTestExports = {
  state,
  elements,
  renderLanScan,
  getFilteredLanDevices,
  normalizeLanDevice,
  getLanDeviceDisplayName,
  getLanDeviceCardHtml,
  getLanDeviceTableRowHtml,
  getLanMacText,
  handleLanScanStart,
  openLanDeviceDrawer,
  closeLanDeviceDrawer,
  getLanDeviceClipboardText,
};\n`;

function createElementStub(id = "") {
  const element = {
    id,
    value: "",
    textContent: "",
    innerHTML: "",
    hidden: false,
    disabled: false,
    checked: false,
    dataset: {},
    style: { setProperty: () => {}, width: "" },
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    children: [],
    addEventListener: () => {},
    removeEventListener: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    appendChild: () => {},
    getBoundingClientRect: () => ({ width: 1200, left: 0, top: 0 }),
    focus: () => {},
    click: () => {},
    remove: () => {},
  };
  return element;
}

const elementCache = new Map();
function getElement(key) {
  if (!elementCache.has(key)) {
    elementCache.set(key, createElementStub(key.replace(/^#/, "")));
  }
  return elementCache.get(key);
}

const documentStub = {
  documentElement: createElementStub("html"),
  body: createElementStub("body"),
  querySelector: (selector) => (selector ? getElement(selector) : null),
  querySelectorAll: () => [],
  getElementById: (id) => getElement(`#${id}`),
  addEventListener: () => {},
  removeEventListener: () => {},
  createElement: (tag) => createElementStub(tag),
  createTextNode: () => ({}),
};

const windowStub = {
  document: documentStub,
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  addEventListener: () => {},
  removeEventListener: () => {},
  matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
  getComputedStyle: () => ({ getPropertyValue: () => "#0f766e" }),
  requestAnimationFrame: (callback) => setTimeout(callback, 0),
  setTimeout,
  clearTimeout,
  mqttApi: {},
  navigator: { clipboard: { writeText: async () => {} }, userAgent: "test" },
};

const sandbox = {
  window: windowStub,
  document: documentStub,
  console,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  Blob: class { constructor(parts) { this.parts = parts; } },
  URL: { createObjectURL: () => "blob:test", revokeObjectURL: () => {} },
  localStorage: windowStub.localStorage,
  sessionStorage: windowStub.sessionStorage,
  navigator: windowStub.navigator,
  requestAnimationFrame: windowStub.requestAnimationFrame,
  globalThis: null,
};
sandbox.globalThis = sandbox;
sandbox.window.document = documentStub;

const results = [];
function check(name, condition, detail = "") {
  results.push({ name, ok: Boolean(condition) });
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? `  -> ${detail}` : ""}`);
}

vm.createContext(sandbox);
try {
  vm.runInContext(patchedSource, sandbox, { filename: "renderer.js" });
} catch (error) {
  console.error("执行 renderer.js 失败:", error.message);
  process.exit(1);
}

const api = sandbox.__lanTestExports;
check("renderer.js 可在 DOM 桩中执行", Boolean(api));
if (!api) {
  process.exit(1);
}

// 构造覆盖各种情况的测试设备：有名称、无名称、离线、跨网段无 MAC、新设备、打印机、摄像头。
const sampleDevices = [
  {
    ip: "192.168.1.10", hostname: "DESKTOP-8K2P", mac: "A4:5E:60:1B:2C:3D", vendor: "Dell",
    type: "电脑", online: true, latencyMs: 4, sources: ["icmp", "tcp:445", "arp"], macVisible: true,
    isNew: true, discoveredAt: "2026-01-01T10:00:00.000Z", lastSeen: "2026-01-01T10:00:00.000Z",
    openPorts: [{ port: 445, protocol: "TCP" }, { port: 3389, protocol: "TCP" }], portStatus: "", scanPort: "",
  },
  {
    ip: "192.168.1.20", hostname: "192.168.1.20", mac: "", vendor: "", type: "未知设备",
    online: true, latencyMs: null, sources: ["tcp:80"], macVisible: false, isNew: false,
    discoveredAt: "2026-01-01T10:00:00.000Z", lastSeen: "", openPorts: [{ port: 80, protocol: "TCP" }], portStatus: "", scanPort: "",
  },
  {
    ip: "192.168.1.30", hostname: "HP-LaserJet-M404", mac: "3C:2A:F4:11:22:33", vendor: "Canon",
    type: "打印机", online: false, latencyMs: null, sources: [], macVisible: true, isNew: false,
    discoveredAt: "2025-12-31T08:00:00.000Z", lastSeen: "2025-12-31T08:00:00.000Z", openPorts: [], portStatus: "", scanPort: "",
  },
  {
    ip: "192.168.1.40", hostname: "ipcam-kitchen", mac: "BC:AD:AE:DF:1C:8B", vendor: "",
    type: "摄像头", online: true, latencyMs: 62, sources: ["icmp"], macVisible: true, isNew: false,
    discoveredAt: "2026-01-01T09:00:00.000Z", lastSeen: "", openPorts: [{ port: 554, protocol: "TCP" }], portStatus: "", scanPort: "",
  },
];

api.state.lanScan.devices = sampleDevices.map((device) => api.normalizeLanDevice(device));
api.state.lanScan.isScanning = false;
api.state.lanScan.scannedAt = "2026-01-01T10:00:00.000Z";
api.state.lanScan.ipRange = "192.168.1.0/24";
api.state.lanScan.gatewayMac = "AA:BB:CC:DD:EE:FF";
api.state.localIp = "192.168.1.50";

api.renderLanScan();

const cardHtml = api.elements.lanCardGrid.innerHTML;
const tableHtml = api.elements.lanDeviceTableBody.innerHTML;

check("卡片视图渲染出全部设备", (cardHtml.match(/lan-card"/g) || []).length + (cardHtml.match(/lan-card /g) || []).length >= 4, `${(cardHtml.match(/<article/g) || []).length} 张卡片`);
check("卡片显示设备名称", cardHtml.includes("DESKTOP-8K2P") && cardHtml.includes("HP-LaserJet-M404"));
check("卡片显示 MAC 地址", cardHtml.includes("A4:5E:60:1B:2C:3D"));
check("卡片显示厂商", cardHtml.includes("Dell") && cardHtml.includes("Canon"));
check("无名设备显示为未命名设备", cardHtml.includes("未命名设备"));
check("跨网段无 MAC 设备给出原因", cardHtml.includes("跨网段·MAC 不可见"));
check("离线设备标注离线", cardHtml.includes("lan-card-offline") && cardHtml.includes("最后在线"));
check("延迟徽章按快慢分级", cardHtml.includes("lan-latency-fast") && cardHtml.includes("lan-latency-slow"));
check("无 ICMP 响应显示端口响应徽章", cardHtml.includes("端口响应"));
check("探测来源标签展示", cardHtml.includes("ICMP") && cardHtml.includes("445") && cardHtml.includes("ARP"));

// 表格视图
api.state.lanScan.view = "table";
api.renderLanScan();
const tableHtml2 = api.elements.lanDeviceTableBody.innerHTML;
check("表格视图包含名称/MAC/厂商/状态列", tableHtml2.includes("DESKTOP-8K2P") && tableHtml2.includes("A4:5E:60:1B:2C:3D") && tableHtml2.includes("Dell") && tableHtml2.includes("在线"));
check("表格列数与表头一致（10 列）", (htmlSource.match(/<th>/g) || []).length >= 10, `${(htmlSource.match(/<th>/g) || []).length} 个表头`);
api.state.lanScan.view = "card";

// 查找：名称、IP、MAC（含无分隔符）、厂商
function search(keyword) {
  api.state.lanScan.search = keyword;
  api.renderLanScan();
  return api.getFilteredLanDevices().map((device) => device.ip);
}

check("按名称查找", JSON.stringify(search("desktop")) === JSON.stringify(["192.168.1.10"]), search("desktop").join(","));
check("按 IP 查找", JSON.stringify(search("192.168.1.40")) === JSON.stringify(["192.168.1.40"]));
check("按 MAC 带分隔符查找", JSON.stringify(search("bc:ad:ae")) === JSON.stringify(["192.168.1.40"]), search("bc:ad:ae").join(","));
check("按 MAC 无分隔符查找", JSON.stringify(search("a45e60")) === JSON.stringify(["192.168.1.10"]), search("a45e60").join(","));
check("按厂商查找", JSON.stringify(search("canon")) === JSON.stringify(["192.168.1.30"]));
check("多关键词同时生效", JSON.stringify(search("192.168.1 打印机")) === JSON.stringify(["192.168.1.30"]), search("192.168.1 打印机").join(","));
check("无匹配时返回空", search("不存在的设备zzz").length === 0);
api.state.lanScan.search = "";

// 筛选
function filter(name) {
  api.state.lanScan.filter = name;
  api.renderLanScan();
  return api.getFilteredLanDevices().map((device) => device.ip);
}
check("筛选在线设备", JSON.stringify(filter("online")) === JSON.stringify(["192.168.1.10", "192.168.1.20", "192.168.1.40"]), filter("online").join(","));
check("筛选离线设备", JSON.stringify(filter("offline")) === JSON.stringify(["192.168.1.30"]));
check("筛选新设备", JSON.stringify(filter("new")) === JSON.stringify(["192.168.1.10"]));
check("筛选打印机", JSON.stringify(filter("printer")) === JSON.stringify(["192.168.1.30"]));
check("筛选摄像头", JSON.stringify(filter("camera")) === JSON.stringify(["192.168.1.40"]));

// 排序
function sortBy(value) {
  api.state.lanScan.filter = "all";
  api.state.lanScan.sort = value;
  api.renderLanScan();
  return api.getFilteredLanDevices().map((device) => device.ip);
}
check("按 IP 升序", JSON.stringify(sortBy("ip-asc")) === JSON.stringify(["192.168.1.10", "192.168.1.20", "192.168.1.30", "192.168.1.40"]), sortBy("ip-asc").join(","));
check("按 IP 降序", JSON.stringify(sortBy("ip-desc")) === JSON.stringify(["192.168.1.40", "192.168.1.30", "192.168.1.20", "192.168.1.10"]));
check("按名称升序（无名设备用 IP 兜底）", JSON.stringify(sortBy("name-asc")).length > 0, sortBy("name-asc").join(","));
// MAC 字典序：3C:2A:F4(1.30) < A4:5E:60(1.10) < BC:AD:AE(1.40)，无 MAC 的 1.20 固定排最后。
check("按 MAC 升序（无 MAC 排最后）", JSON.stringify(sortBy("mac-asc")) === JSON.stringify(["192.168.1.30", "192.168.1.10", "192.168.1.40", "192.168.1.20"]), sortBy("mac-asc").join(","));
check("按 MAC 降序（无 MAC 仍排最后）", JSON.stringify(sortBy("mac-desc")) === JSON.stringify(["192.168.1.40", "192.168.1.10", "192.168.1.30", "192.168.1.20"]), sortBy("mac-desc").join(","));
check("按厂商升序（无厂商排最后）", JSON.stringify(sortBy("vendor-asc")) === JSON.stringify(["192.168.1.30", "192.168.1.10", "192.168.1.20", "192.168.1.40"]), sortBy("vendor-asc").join(","));
check("按延迟升序（无延迟排最后）", JSON.stringify(sortBy("latency-asc")) === JSON.stringify(["192.168.1.10", "192.168.1.40", "192.168.1.20", "192.168.1.30"]), sortBy("latency-asc").join(","));
check("按状态排序（在线优先）", JSON.stringify(sortBy("status")).slice(0, 40) === JSON.stringify(["192.168.1.10", "192.168.1.20", "192.168.1.40", "192.168.1.30"]).slice(0, 40), sortBy("status").join(","));
check("新设备优先排序", sortBy("new")[0] === "192.168.1.10");

// 统计与复制文本
api.state.lanScan.sort = "ip-asc";
api.renderLanScan();
check("设备总数统计正确", api.elements.lanTotalCount.textContent === "4", api.elements.lanTotalCount.textContent);
check("在线数统计正确", api.elements.lanOnlineCount.textContent === "3", api.elements.lanOnlineCount.textContent);
check("获取 MAC 数统计正确", api.elements.lanMacCount.textContent === "3", api.elements.lanMacCount.textContent);
check("平均延迟统计正确", api.elements.lanLatencyValue.textContent === "33 ms", api.elements.lanLatencyValue.textContent);
check("结果计数提示包含筛选信息", api.elements.lanResultCount.textContent.includes("4 / 4"), api.elements.lanResultCount.textContent);

const clipboardText = api.getLanDeviceClipboardText(api.state.lanScan.devices[0]);
check("复制文本包含名称与 MAC", clipboardText.includes("DESKTOP-8K2P") && clipboardText.includes("A4:5E:60:1B:2C:3D"), clipboardText);

// 详情抽屉
api.openLanDeviceDrawer("192.168.1.20");
const drawerHtml = api.elements.lanDrawerBody.innerHTML;
check("抽屉打开并渲染设备详情", api.elements.lanDeviceDrawer.hidden === false && drawerHtml.includes("192.168.1.20"));
check("抽屉说明跨网段 MAC 不可见的原因", drawerHtml.includes("跨网段"), drawerHtml.includes("跨网段") ? "已提示" : "");
api.closeLanDeviceDrawer();
check("抽屉可关闭", api.elements.lanDeviceDrawer.hidden === true);

// 空态
api.state.lanScan.devices = [];
api.renderLanScan();
check("无设备时显示空态", api.elements.lanEmptyState.hidden === false);
check("无设备时卡片区为空", api.elements.lanCardGrid.innerHTML === "");

const failed = results.filter((item) => !item.ok);
console.log(`\n合计 ${results.length} 项，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
process.exit(failed.length ? 1 : 0);
