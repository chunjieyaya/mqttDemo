const fs = require("fs/promises");
const path = require("path");
const rcedit = require("rcedit");

module.exports = async function applyWindowsIcon(context) {
  if (context.electronPlatformName !== "win32") {
    return;
  }

  const iconPath = path.join(context.packager.projectDir, "build-assets", "app-icon.ico");
  const exePath = path.join(
    context.appOutDir,
    `${context.packager.appInfo.productFilename}.exe`
  );

  await fs.access(iconPath);
  await fs.access(exePath);

  // 这里不要依赖 electron-builder 内置 rcedit。
  // 当前机器解压 winCodeSign 时会因为符号链接权限失败；独立 rcedit 只包含 Windows 可执行文件，
  // 能在 afterPack 阶段把图标写进最终应用 exe，同时避开签名工具包的解压问题。
  await rcedit(exePath, {
    icon: iconPath,
  });

  console.log(`Applied Windows exe icon: ${exePath}`);
};
