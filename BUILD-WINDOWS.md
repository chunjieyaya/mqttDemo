# Windows 打包与签名说明

本项目使用 `electron-builder` 打包 Windows 安装包和便携版。

## 1. 常规打包

未签名打包命令：

```powershell
npm run build:win
```

打包产物默认输出到 `dist` 目录，主要会看到：

- `dist\win-unpacked\MQTT调试工具.exe`
- `dist\*.exe` 的 NSIS 安装包
- `dist\*.exe` 的 portable 绿色版

说明：

- `npm run build:win` 会先自动执行图标生成，基于当前 `build-assets/app.ico` 生成打包专用图标 `build-assets/app-icon.ico`，补齐 Electron Windows 打包要求的 `256x256` 尺寸。
- `npm run build:win` 额外关闭了 `signAndEditExecutable`，用于规避当前机器上 `winCodeSign` 解压符号链接权限不足的问题，适合内部测试包。
- `win-unpacked` 里的 exe 只是解包后的程序目录，未安装、未签名时更容易被 Windows 的 Smart App Control 拦截。
- 实际分发时，优先让测试人员使用 `dist` 目录下的安装包或 portable 包，不要直接双击 `win-unpacked` 里的 exe。

## 2. 强制签名打包

如果已经有 `.pfx` 代码签名证书，当前项目默认读取项目根目录下的证书文件：

```text
mqtttest.pfx
```

证书密码不要再写进 `package.json`，改为在当前 PowerShell 会话中设置环境变量：

```powershell
$env:CSC_KEY_PASSWORD="你的证书密码"
```

然后执行：

```powershell
npm run build:win:signed
```

说明：

- 当前项目已经默认配置为使用 `mqtttest.pfx`。如果你改了证书文件名或位置，需要同步修改 `package.json`。
- 证书密码改为通过 `CSC_KEY_PASSWORD` 传入，避免明文出现在仓库配置里。
- `build:win:signed` 会先自动生成图标，再执行签名前置检查；如果没配置证书，会在真正打包前直接失败，避免等到打包后半段才报错。
- `build:win:signed` 同样关闭了 `signAndEditExecutable`，用于绕过当前环境里 `winCodeSign` 的符号链接权限和下载依赖，让 signed 构建更稳定地落到“证书配置是否正确”这个关键问题上。
- 如果你后续确实需要恢复 `signAndEditExecutable` 这一步，请再额外处理 `winCodeSign` 的权限、缓存和网络访问问题。
- 如果未设置证书密码或密码错误，打包会直接失败。这是故意保留的保护行为，避免误发未签名版本。

## 3. 为什么会被 Smart App Control 拦截

如果看到“智能应用控制已阻止可能不安全的应用”，通常原因是：

- 当前产物没有代码签名，系统无法确认发布者。
- 应用是新程序，Windows / Defender 信誉还没建立。

这不代表 Electron 打包失败，而是系统安全策略在拦截“未知发布者”程序。

## 4. 建议的使用方式

开发自测：

```powershell
npm run dev
```

内部测试：

- 能签名就签名后再发包。
- 不能签名时，优先发安装包或 portable 包，不建议直接发 `win-unpacked` 目录。

正式发布：

- 使用受信任的 Windows 代码签名证书。
- 优先维护稳定的安装包分发流程，而不是依赖用户手动绕过系统拦截。

## 5. GitHub Actions 自动打包

项目已提供 GitHub Actions 配置：

```text
.github/workflows/build-windows.yml
```

触发方式有两种：

1. 手动触发：进入 GitHub 仓库的 `Actions` 页面，选择 `Build Windows`，点击 `Run workflow`。
2. 打标签触发：推送 `v*` 格式的 Git 标签，例如：

```powershell
git tag v1.0.0
git push origin v1.0.0
```

Actions 会在 `windows-latest` 环境执行：

```powershell
npm ci
npm run build:win
```

打包完成后，在本次 Actions 运行详情页的 `Artifacts` 区域下载 `windows-build`。里面包含 `dist` 目录下生成的安装包和 portable 绿色版。

说明：

- 当前 GitHub 自动打包走的是未签名构建，适合内部测试。
- 未签名包可能被 Windows Smart App Control 或 Defender 提示拦截，这是正常的未知发布者限制。
- `.pfx` / `.p12` 证书不要提交到仓库。后续如果要在 GitHub Actions 里做签名，应改用 GitHub Secrets 保存证书和密码，再单独增加签名构建流程。
