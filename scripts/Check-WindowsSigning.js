const fs = require("fs");
const path = require("path");

function readPackageJson() {
  const packageJsonPath = path.join(process.cwd(), "package.json");
  return JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
}

function firstNonEmpty(values) {
  return values.find((value) => typeof value === "string" && value.trim() !== "");
}

function looksLikeLocalPfxPath(value) {
  if (!value) {
    return false;
  }

  const normalized = value.trim();
  if (/^https?:\/\//i.test(normalized) || /^file:\/\//i.test(normalized) || /^base64:/i.test(normalized)) {
    return false;
  }

  return /\.(p12|pfx)$/i.test(normalized);
}

function resolveFromCwd(filePath) {
  if (path.isAbsolute(filePath)) {
    return filePath;
  }

  return path.join(process.cwd(), filePath);
}

function printError(message) {
  console.error(`[sign:check] ${message}`);
}

function printInfo(message) {
  console.log(`[sign:check] ${message}`);
}

const pkg = readPackageJson();
const build = pkg.build || {};
const win = build.win || {};
const signOptions = win.signtoolOptions || build.signtoolOptions || {};

// 这里同时兼容环境变量、win 配置和 signtoolOptions，避免前置检查比 electron-builder 更“窄”而误报。
const certificateFile = firstNonEmpty([
  process.env.WIN_CSC_LINK,
  process.env.CSC_LINK,
  signOptions.certificateFile,
  win.certificateFile,
  build.certificateFile,
]);

const certificatePassword = firstNonEmpty([
  process.env.WIN_CSC_KEY_PASSWORD,
  process.env.CSC_KEY_PASSWORD,
  signOptions.certificatePassword,
  win.certificatePassword,
  build.certificatePassword,
]);

const certificateSubjectName = firstNonEmpty([
  signOptions.certificateSubjectName,
  win.certificateSubjectName,
  build.certificateSubjectName,
]);

const certificateSha1 = firstNonEmpty([
  signOptions.certificateSha1,
  win.certificateSha1,
  build.certificateSha1,
]);

if (!certificateFile && !certificateSubjectName && !certificateSha1) {
  printError("未检测到 Windows 代码签名配置。");
  printError("请至少配置以下任意一种方式后再执行 npm run build:win:signed：");
  printError("1. 设置 CSC_LINK / WIN_CSC_LINK 指向 .pfx/.p12 证书");
  printError("2. 在 package.json 的 build.win.signtoolOptions 中配置 certificateFile");
  printError("3. 在 Windows 证书存储中使用 certificateSubjectName 或 certificateSha1");
  process.exit(1);
}

if (certificateFile && looksLikeLocalPfxPath(certificateFile)) {
  const resolvedCertificatePath = resolveFromCwd(certificateFile);
  if (!fs.existsSync(resolvedCertificatePath)) {
    printError(`证书文件不存在: ${resolvedCertificatePath}`);
    process.exit(1);
  }

  printInfo(`检测到证书文件: ${resolvedCertificatePath}`);
} else if (certificateFile) {
  // CSC_LINK 也可能是 URL 或 base64，这里只提示，不强行按本地文件校验。
  printInfo("检测到证书来源配置，跳过本地文件存在性校验。");
} else if (certificateSubjectName || certificateSha1) {
  printInfo("检测到证书存储配置，将由 signtool 从 Windows 证书存储中查找证书。");
}

if (certificateFile && !certificatePassword) {
  printInfo("未检测到证书密码，若你的 .pfx/.p12 需要密码，请设置 CSC_KEY_PASSWORD 或 WIN_CSC_KEY_PASSWORD。");
}

printInfo("Windows 签名前置检查通过。");
