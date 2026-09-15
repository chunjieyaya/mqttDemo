// 局域网设备发现功能的独立验证脚本（开发期使用，不参与打包）。
// 用法：node scripts/test-lan-scan.js
// 说明：main.js 依赖 electron 运行时，这里拦截 Electron 相关依赖后直接验证纯逻辑与真实探测函数。
const Module = require("module");
const path = require("path");

const originalLoad = Module._load;
Module._load = function patchedLoad(request, parent, isMain) {
  if (request === "electron") {
    // whenReady 故意返回永不 resolve 的 Promise：验证脚本只关心内部函数，不需要真的创建窗口。
    const fakeWindow = {
      setMenuBarVisibility: () => {},
      loadFile: () => Promise.resolve(),
      on: () => {},
      once: () => {},
      isDestroyed: () => false,
      close: () => {},
      center: () => {},
      show: () => {},
      webContents: { send: () => {}, on: () => {} },
    };
    return {
      app: {
        isPackaged: false,
        getPath: () => process.cwd(),
        on: () => {},
        whenReady: () => new Promise(() => {}),
        requestSingleInstanceLock: () => true,
        quit: () => {},
      },
      BrowserWindow: class { constructor() { return fakeWindow; } static getAllWindows() { return []; } },
      ipcMain: { handle: () => {}, on: () => {}, removeListener: () => {} },
      Menu: { buildFromTemplate: () => ({ popup: () => {} }) },
      Tray: class { setToolTip() {} setTitle() {} setContextMenu() {} on() {} destroy() {} },
      shell: { showItemInFolder: () => {} },
    };
  }
  if (request === "node-ip2region") {
    return { create: () => ({ btreeSearchSync: () => ({ region: "中国|0|广东省|深圳市|联通" }) }) };
  }
  if (request === "sudo-prompt") {
    return { exec: (_command, _options, callback) => callback(new Error("测试环境不执行提权命令")) };
  }
  if (request === "aedes") {
    return { Aedes: { createBroker: async () => ({ on: () => {}, handle: () => {} }) } };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const mainPath = path.resolve(__dirname, "..", "electron", "main.js");
const main = require(mainPath);

const results = [];
function check(name, condition, detail = "") {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? `  -> ${detail}` : ""}`);
}

async function run() {
  // 1) IP 段 / CIDR 展开
  const cidr = main.expandIpRange("192.168.1.0/24");
  check("CIDR /24 展开为 254 个可用地址", cidr.length === 254 && cidr[0] === "192.168.1.1" && cidr[253] === "192.168.1.254", `${cidr.length} 个，首 ${cidr[0]}，末 ${cidr[cidr.length - 1]}`);

  const range = main.expandIpRange("10.0.3.1-10.0.3.10");
  check("起止写法仍可用", range.length === 10 && range[0] === "10.0.3.1");

  const shortRange = main.expandIpRange("10.0.3.1-10");
  check("末段简写仍可用", shortRange.length === 10 && shortRange[9] === "10.0.3.10");

  const slash30 = main.expandIpRange("10.0.0.0/30");
  check("/30 只取 2 个主机地址", slash30.length === 2 && slash30[0] === "10.0.0.1" && slash30[1] === "10.0.0.2", slash30.join(","));

  let overLimit = false;
  try {
    main.expandIpRange("10.0.0.0/8");
  } catch {
    overLimit = true;
  }
  check("超量网段被拒绝", overLimit);

  // 2) OUI 厂商识别
  check("Dell OUI 识别", main.lookupMacVendor("A4:5E:60:1B:2C:3D") === "Dell", main.lookupMacVendor("A4:5E:60:1B:2C:3D"));
  check("Huawei OUI 识别", main.lookupMacVendor("00-1E-10-AA-BB-CC") === "Huawei", main.lookupMacVendor("00-1E-10-AA-BB-CC"));
  check("随机/本地 MAC 被标注", main.lookupMacVendor("02:11:22:33:44:55").includes("本地管理"), main.lookupMacVendor("02:11:22:33:44:55"));
  check("未知 OUI 返回空", main.lookupMacVendor("AA:BB:CC:DD:EE:FF") === "", `"${main.lookupMacVendor("AA:BB:CC:DD:EE:FF")}"`);
  check("全零 MAC 视为空", main.lookupMacVendor("00:00:00:00:00:00") === "");

  // 3) 旧缓存兼容 + 新字段规范化
  const legacy = main.normalizeLanScanDevices([
    { ip: "192.168.1.9", hostname: "old-host", mac: "a4-5e-60-11-22-33", openPorts: [445] },
  ]);
  check("旧缓存设备可读且补齐新字段",
    legacy.length === 1
      && legacy[0].vendor === "Dell"
      && legacy[0].online === true
      && legacy[0].mac === "A4:5E:60:11:22:33"
      && legacy[0].macVisible === true
      && Array.isArray(legacy[0].sources)
      && legacy[0].openPorts.length === 1,
    JSON.stringify(legacy[0]));

  // 4) 真实 ARP 表读取（本机必然有至少一条记录）
  const arpTable = await main.readArpTable();
  check("ARP 表可批量读取", arpTable instanceof Map && arpTable.size >= 1, `${arpTable.size} 条记录`);
  const firstArp = [...arpTable.entries()][0];
  if (firstArp) {
    console.log(`      示例：${firstArp[0]} -> ${firstArp[1]} (${main.lookupMacVendor(firstArp[1]) || "厂商未知"})`);
  }

  // 5) 真实探测本机（应被识别为本机且带 MAC）
  const localIp = main.getLocalIPv4();
  const localProbe = await main.probeLanHost(localIp, {}, new Map());
  check("本机探测返回自带 MAC",
    localProbe && localProbe.ip === localIp && localProbe.mac && localProbe.type === "本机",
    localProbe ? `${localProbe.hostname} / ${localProbe.mac} / ${localProbe.type}` : "无结果");

  // 6) 真实探测回环与不可达地址
  const loopback = await main.probeLanHost("127.0.0.1", {}, new Map());
  check("回环地址被识别为在线", Boolean(loopback), loopback ? `hostname=${loopback.hostname}` : "null");

  const dead = await main.probeLanHost("192.0.2.123", {}, new Map());
  check("不可达地址不产生设备", dead === null, dead ? JSON.stringify(dead) : "null");

  // 7) 端口探测（本机 445/139 是否开放因环境而异，这里只验证函数能正常返回结构）
  const portResult = await main.probeHostPorts(localIp, [445, 139, 135, 22, 3389, 80, 443]);
  check("端口探测返回数组结构", Array.isArray(portResult.openPorts), `开放端口: ${portResult.openPorts.join(", ") || "无"}`);

  // 8) NetBIOS 名称解析（不要求一定成功，但必须在超时内返回字符串）
  const netbiosName = await main.resolveNetbiosName(localIp);
  check("NetBIOS 查询能在超时内返回", typeof netbiosName === "string", `结果: "${netbiosName}"`);

  // 9) 默认网段推断
  check("默认扫描段覆盖本机", main.expandIpRange(`${localIp.split(".").slice(0, 3).join(".")}.1-${localIp.split(".").slice(0, 3).join(".")}.254`).includes(localIp), localIp);

  // 9.1) ARP 有记录但无任何响应的主机：仍然收录（用户要求"所有设备可见"），但不计入在线
  const arpOnlyIp = [...arpTable.keys()].find((ip) => ip !== localIp && !ip.endsWith(".255"));
  if (arpOnlyIp) {
    const arpOnlyResult = await main.probeLanHost(arpOnlyIp, { enableIcmp: false, enableTcp: false, resolveName: false }, arpTable);
    check("仅 ARP 命中的设备被收录且标记为不在线",
      Boolean(arpOnlyResult) && arpOnlyResult.online === false && arpOnlyResult.mac === arpTable.get(arpOnlyIp),
      arpOnlyResult ? `${arpOnlyIp} mac=${arpOnlyResult.mac} online=${arpOnlyResult.online}` : "未收录");
  } else {
    check("仅 ARP 命中的设备被收录且标记为不在线", true, "当前 ARP 表无可用于验证的条目，跳过");
  }

  // 9.2) 反向 DNS 噪声过滤
  check("反向 DNS 噪声 bogon 被过滤", main.sanitizeResolvedHostname("bogon") === "" && main.sanitizeResolvedHostname("localhost") === "" && main.sanitizeResolvedHostname("192.168.1.5") === "");
  check("正常主机名保留", main.sanitizeResolvedHostname("DESKTOP-8K2P") === "DESKTOP-8K2P");

  // 9.3) 端口特征参与设备类型判断
  check("445/139/135 端口组合识别为电脑", main.guessLanDeviceType("", "", "10.0.0.5", "", [{ port: 445 }, { port: 139 }]) === "电脑");
  check("9100 端口识别为打印机", main.guessLanDeviceType("", "", "10.0.0.6", "", [{ port: 9100 }]) === "打印机");
  check("554 端口识别为摄像头", main.guessLanDeviceType("", "", "10.0.0.7", "", [{ port: 554 }]) === "摄像头");

  // 10) 完整扫描链路：真实跑一段小网段，验证进度推送、MAC/名称/厂商字段与历史保存
  const service = new main.MqttService();
  const pushed = [];
  service.mainWindow = null;
  service.sendToRenderer = (channel, payload) => pushed.push({ channel, payload });
  service.saveLanScanHistory = async () => {};

  const base = localIp.split(".").slice(0, 3).join(".");
  const localLastOctet = Number.parseInt(localIp.split(".")[3], 10);
  const rangeStart = Math.max(1, localLastOctet - 4);
  const rangeEnd = Math.min(254, localLastOctet + 4);
  const scanRange = `${base}.${rangeStart}-${base}.${rangeEnd}`;
  const payload = await service.scanLan(scanRange);
  const progressPushes = pushed.filter((item) => item.channel === "lan-scan:progress");
  const donePush = pushed.find((item) => item.channel === "lan-scan:done");
  const selfDevice = payload.devices.find((device) => device.ip === localIp);

  check("扫描返回进度与完成事件", progressPushes.length >= 1 && Boolean(donePush), `progress ${progressPushes.length} 次`);
  check("扫描结果包含本机且带 MAC", Boolean(selfDevice) && Boolean(selfDevice.mac), selfDevice ? `${selfDevice.hostname} / ${selfDevice.mac} / ${selfDevice.vendor || "厂商未知"}` : "未找到本机");
  check("设备字段完整（名称/MAC/延迟/来源/在线态）",
    payload.devices.every((device) => typeof device.hostname === "string"
      && typeof device.mac === "string"
      && typeof device.online === "boolean"
      && Array.isArray(device.sources)
      && typeof device.macVisible === "boolean"),
    payload.devices.map((device) => `${device.ip}(${device.hostname},mac=${device.mac || "-"},lat=${device.latencyMs})`).join(" | "));
  check("扫描完成后 isScanning 为 false 且 percent 为 100", payload.isScanning === false && payload.percent === 100);
  check("扫描状态可被 getState 读出", service.getState().lanScan.devices.length === payload.devices.length, `getState 设备数 ${service.getState().lanScan.devices.length}`);

  // 11) 停止扫描
  const stopResult = service.stopLanScan();
  check("无扫描任务时停止返回失败", stopResult.ok === false, JSON.stringify(stopResult));

  // 12) 单机重测
  const pingResult = await service.pingLanHost(localIp);
  check("单机重测返回在线与设备信息", pingResult.ok === true && pingResult.online === true && Boolean(pingResult.device), pingResult.device ? `${pingResult.device.hostname} ${pingResult.device.latencyMs}ms` : "无");

  const offlinePing = await service.pingLanHost("192.0.2.77");
  check("重测不存在的地址不新增设备", offlinePing.ok === true && offlinePing.online === false && service.getState().lanScan.devices.every((device) => device.ip !== "192.0.2.77"));

  const failed = results.filter((item) => !item.ok);
  console.log(`\n合计 ${results.length} 项，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
  process.exit(failed.length ? 1 : 0);
}

// require 返回时 main.js 尚未执行完（它是同步加载 electron 主进程脚本的），
// 因此把验证放到下一个事件循环，确保 module.exports 已经赋值。
setImmediate(() => {
  run().catch((error) => {
    console.error("验证脚本异常:", error);
    process.exit(1);
  });
});
