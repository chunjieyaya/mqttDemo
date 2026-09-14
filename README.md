# 春杰工具箱

一个基于 Electron 的桌面网络调试工具，面向 MQTT、TCP、UDP、WebSocket、HTTP 和局域网调试场景。

项目同时提供 Git 命令速查和 JSON / 进制转换等辅助功能，适合开发、联调、协议测试和日常排障使用。

## 目录

- [项目特性](#项目特性)
- [运行环境](#运行环境)
- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [功能说明](#功能说明)
- [数据文件](#数据文件)
- [开发说明](#开发说明)
- [构建与发布](#构建与发布)
- [GitHub Actions](#github-actions)
- [常见问题](#常见问题)

## 项目特性

### 网络调试

- MQTT 客户端连接
- MQTT Broker 服务端
- MQTT 主题订阅
- MQTT 消息发布
- MQTT 发布历史和收藏
- TCP 客户端和服务端
- UDP 客户端和服务端
- UDP 单地址发送
- UDP IP 段批量发送
- UDP 广播发送
- UDP 广播监听与自动解析
- WebSocket 客户端和服务端
- 网络连接查看
- 网络进程定位
- 局域网设备扫描
- TCP / UDP 端口扫描
- Ping 检测

### 开发辅助

- HTTP 请求工具，提供类似 Postman 的基础能力
- HTTP 方法：GET、POST、PUT、PATCH、DELETE、HEAD、OPTIONS
- HTTP Params 查询参数
- HTTP Headers 请求头
- HTTP Body 请求体
- HTTP 响应状态、响应头、响应体和耗时展示
- 粘贴带查询参数的 URL 时，自动解析到 Params
- HTTP 历史请求可持久化、载入编辑、再次发送和删除
- JSON 格式化和树形查看
- 十进制与十六进制转换
- XOR 校验计算
- 文本与 ASCII 编码转换
- Git 命令分组速查
- Git 常见场景命令和分步骤说明

## 运行环境

建议使用以下环境：

- Windows 10 或更高版本
- Node.js 20
- npm

项目当前使用的主要运行依赖：

- Electron `35.x`
- electron-builder `25.x`
- mqtt `5.x`
- aedes `1.x`
- ws `8.x`
- mqtt-packet `9.x`

## 快速开始

### 1. 安装依赖

在项目根目录执行：

```powershell
npm install
```

如果需要严格按照锁定版本安装，使用：

```powershell
npm ci
```

### 2. 启动开发环境

```powershell
npm run dev
```

或者：

```powershell
npm start
```

`dev` 和 `start` 当前都会启动 Electron 应用。

### 3. 运行基本流程

1. 启动应用。
2. 从左侧菜单选择目标工具。
3. 填写服务器地址、端口、消息或请求内容。
4. 点击连接、启动、发送或扫描按钮。
5. 在日志、响应区或结果表格中查看结果。

## 项目结构

```text
mqttDemo/
├─ electron/
│  ├─ main.js                 # Electron 主进程和网络能力
│  └─ preload.js              # 主进程与渲染进程之间的安全桥梁
├─ src/
│  ├─ index.html              # 页面结构
│  ├─ renderer.js             # 页面状态、事件和功能逻辑
│  └─ styles.css              # 页面样式
├─ build-assets/              # 应用图标等打包资源
├─ scripts/
│  ├─ Apply-WindowsIcon.js    # 打包后应用图标处理
│  ├─ Check-WindowsSigning.js # Windows 签名环境检查
│  └─ Generate-BuildIcon.ps1  # 生成打包图标
├─ .github/workflows/
│  ├─ build-windows.yml       # Windows 自动构建
│  └─ npm-publish.yml         # Windows 构建产物发布流程
├─ doc/
│  ├─ 项目开发文件.md
│  └─ 项目修改记录.md
├─ package.json
├─ package-lock.json
├─ BUILD-WINDOWS.md
└─ README.md
```

## 功能说明

### MQTT 客户端

MQTT 客户端用于连接远程 MQTT Broker。

支持配置：

- 服务器地址
- 服务器端口
- 用户名
- 密码
- Client ID
- 多个订阅主题

典型流程：

1. 填写 MQTT Broker 地址和端口。
2. 如果 Broker 开启认证，填写用户名和密码。
3. 点击“连接”。
4. 在订阅主题区域添加主题。
5. 在消息发布区域填写主题和内容。
6. 点击“发布”。
7. 在消息日志中查看收发内容。

默认配置：

```text
服务器：localhost
端口：1883
```

### MQTT Broker 服务端

应用内置 MQTT Broker 服务端能力，可以直接在本机启动一个 MQTT 服务。

支持：

- 自定义监听端口
- 固定管理账号认证
- 设备动态密码认证
- 展示本机多个可用 IPv4 地址
- 查看已连接客户端
- 查看客户端订阅主题
- 向客户端发布消息

服务端实际监听 `0.0.0.0`，即同时监听本机所有网卡，而不是只绑定页面中选中的某一个 IP。“连接 IP”下拉框用于帮助其他设备选择应当填写的 Broker 地址，不会改变服务端的监听范围。

启动后，其他 MQTT 客户端可以使用以下形式连接：

```text
mqtt://本机IP:监听端口
```

当本机存在有线网卡、无线网卡、虚拟网卡或 VPN 时，下拉框中可能出现多个 IP，并会同时显示网卡名称和 MAC 地址以便区分。应选择与客户端处于同一网络且能互相访问的地址，例如同一 Wi-Fi 下常见的 `192.168.x.x` 地址。切换网络或 DHCP 重新分配地址后，旧 IP 可能失效，需要重新查看当前连接 IP。

如果只在本机测试，也可以使用：

```text
mqtt://127.0.0.1:监听端口
```

服务端认证规则与 `D:\code\wtpd\wt-mq\MyMqServer.cs` 保持一致，不允许匿名连接：

| 客户端类型 | 用户名 | 密码 |
| --- | --- | --- |
| 管理端 | `aopadmin` | `aopadmin123` |
| 设备端 | `Signature\|aopDevice` | `Base64(HMAC-SHA1(Client ID, 固定密钥))` |

设备端动态密码使用以下固定密钥：

```text
obu8k6togwsfcwpsbemvfznx3cmnqjti
```

认证失败日志只记录失败原因和 Client ID，不会打印客户端提交的密码或计算出的预期密码。

### TCP 调试

TCP 模块包含客户端和服务端两部分。

客户端支持：

- 连接指定 IP 和端口
- 按 IP 段批量发送
- Ping 检测
- 自定义消息类型

服务端支持：

- 自定义监听端口
- 查看已连接客户端
- 向指定客户端或全部客户端发送数据

### UDP 调试

UDP 模块支持无连接数据报发送和接收。

客户端配置包括：

- 目标地址
- 单地址或 IP 段模式
- 目标端口
- 本地端口

UDP 服务端可以监听指定端口，接收来自客户端的数据。

### UDP 广播

左侧菜单中的“发送广播”用于向局域网广播 UDP 数据。

常用广播地址：

```text
255.255.255.255
```

当前网段广播地址示例：

```text
192.168.1.255
```

使用流程：

1. 打开“发送广播”菜单。
2. 选择常用广播地址，或切换为“手工输入”。
3. 输入广播地址。
4. 手工输入目标端口，端口范围是 `1-65535`。
5. 选择数据类型。
6. 输入广播内容。
7. 点击“发送广播”。

广播功能会在主进程中创建 UDP socket，并显式开启广播权限。它不要求提前打开 UDP 客户端。

#### UDP 广播监听

在“发送广播”页面的“广播监听”区域输入端口并点击“开始监听”，即可持续接收该端口上的 UDP 数据。监听记录会自动展示：

- 自动识别结果：UTF-8 普通文本、JSON 或二进制/十六进制；
- 原始普通文本；
- JSON 格式化内容；
- 十六进制字节；
- 十进制字节数组；
- 数据长度和发送方地址。

发送广播和接收广播使用独立 socket，因此发送完成后不会影响监听。监听端口被占用时，页面会提示启动失败。

注意：

- Windows 防火墙可能阻止 UDP 广播。
- 目标设备必须监听相同端口。
- `255.255.255.255` 不一定能跨越路由器。
- 不同网卡和网络环境可能需要使用具体网段的广播地址。

### WebSocket 调试

WebSocket 模块支持：

- 客户端连接
- 服务端监听
- 文本、JSON、Base64 和十六进制消息
- 客户端列表
- 消息日志
- 收藏和历史记录

客户端地址示例：

```text
ws://localhost:8080
wss://example.com/socket
```

### HTTP 请求

HTTP 请求菜单提供类似 Postman 的基础请求编辑能力。

请求编辑区域包括：

- 请求方法
- 请求 URL
- Params 查询参数
- Headers 请求头
- Body 请求体

请求示例：

```text
方法：GET
URL：https://example.com/api/users
```

带查询参数的 URL：

```text
https://example.com/api/users?page=1&size=20
```

将 URL 粘贴到地址输入框后，页面会自动把 `page=1` 和 `size=20` 拆分到 Params 区域。

POST JSON 示例：

```text
方法：POST
URL：https://example.com/api/users
Headers:
Content-Type: application/json
Body:
{
  "name": "mqttDemo"
}
```

HTTP 请求在 Electron 主进程中执行，避免渲染进程加载本地 `file://` 页面时受到浏览器跨域限制。

### 局域网扫描

局域网扫描支持：

- 指定 IP 或 IP 段扫描
- 设备发现
- 设备分类
- 搜索扫描结果
- 开放端口检查
- TCP / UDP 端口检测

扫描范围较大时会受到以下因素影响：

- 当前网络速度
- 防火墙策略
- 目标设备是否响应
- 扫描并发数

### 当前网络连接

当前网络连接功能基于 Windows `netstat -ano` 和 PowerShell 信息获取：

- 本地地址
- 远程地址
- 协议
- 连接状态
- PID
- 进程名
- 进程命令
- 可执行文件路径
- 远程 IP 位置

部分进程的命令行和可执行文件路径可能需要管理员权限才能读取。

### JSON 和进制工具

JSON 工具支持：

- JSON 格式化
- 树形展示
- 复制格式化结果
- 导出 JSON 文件

进制工具支持：

- 十进制转十六进制
- 十六进制转十进制
- XOR 校验
- 文本转编码值
- 编码值转文本

## 数据文件

应用会在启动目录中读取或生成以下文件：

| 文件 | 作用 |
| --- | --- |
| `mqttconfig.json` | MQTT、TCP、UDP、WebSocket 配置 |
| `mqttfavorites.json` | 消息和网络发送收藏 |
| `mqttpublishhistory.json` | MQTT 发布历史 |
| `lanscanhistory.json` | 局域网扫描历史 |

配置路径规则：

- 开发环境：当前工作目录
- 普通安装包：应用可执行文件所在目录
- portable 版本：优先使用 `PORTABLE_EXECUTABLE_DIR`

不要把密码、Token 或生产环境敏感信息提交到 Git 仓库。

## 开发说明

### Electron 进程职责

#### 主进程：`electron/main.js`

负责：

- 创建主窗口和加载窗口
- 创建系统托盘
- 注册 IPC
- 读取和保存配置
- MQTT 客户端与 Broker
- TCP / UDP socket
- UDP 广播
- WebSocket 客户端与服务端
- HTTP 请求
- 局域网扫描
- 网络连接和进程信息获取

#### 预加载脚本：`electron/preload.js`

通过 `contextBridge` 向渲染进程暴露 `window.mqttApi`，例如：

```javascript
window.mqttApi.getInitialState();
window.mqttApi.connect(payload);
window.mqttApi.publish(payload);
window.mqttApi.sendBroadcast(payload);
window.mqttApi.sendHttpRequest(payload);
```

渲染进程不直接访问 Node.js 高权限 API。

#### 渲染进程：`src/renderer.js`

负责：

- 页面状态管理
- 菜单切换
- 表单事件
- 日志渲染
- MQTT / 网络工具交互
- Git 命令和场景展示
- HTTP 请求编辑和响应展示

### IPC 命名约定

当前主要 IPC 通道包括：

```text
app:get-initial-state
config:update
mqtt:connect
mqtt:disconnect
mqtt:publish
tcp:connect-client
tcp:send-client
udp:open-client
udp:send-client
udp:send-broadcast
websocket:connect
websocket:send
lan-scan:start
network:get-connections
http:send-request
```

新增主进程能力时，通常需要同步修改：

1. `electron/main.js`：实现能力并注册 IPC。
2. `electron/preload.js`：暴露安全 API。
3. `src/index.html`：增加页面控件。
4. `src/renderer.js`：绑定事件并处理状态。
5. `src/styles.css`：补充布局和样式。

### 修改代码后的检查

建议至少执行：

```powershell
node --check .\electron\main.js
node --check .\electron\preload.js
node --check .\src\renderer.js
git diff --check
```

## 构建与发布

### 普通构建

```powershell
npm run build
```

### Windows 构建

```powershell
npm run build:win
```

Windows 构建会：

1. 生成打包图标。
2. 执行 electron-builder。
3. 生成 NSIS 安装包。
4. 生成 portable 便携版。
5. 输出到 `dist` 目录。

常见产物：

```text
dist\
├─ win-unpacked\
├─ *.exe
└─ *.blockmap
```

测试时建议优先使用安装包或 portable 版本，不建议直接分发 `win-unpacked` 目录中的 exe。

### 签名构建

项目默认使用根目录下的：

```text
mqtttest.pfx
```

签名前先设置证书密码：

```powershell
$env:CSC_KEY_PASSWORD="你的证书密码"
```

然后执行：

```powershell
npm run build:win:signed
```

检查签名环境：

```powershell
npm run sign:check
```

证书文件和密码不应提交到仓库。

更完整的 Windows 打包、签名和 Smart App Control 说明请查看：

```text
BUILD-WINDOWS.md
```

## GitHub Actions

项目包含 Windows 自动构建工作流：

```text
.github/workflows/build-windows.yml
.github/workflows/npm-publish.yml
```

触发方式：

1. 在 GitHub Actions 页面手动运行。
2. 推送 `v*` 格式的 Git 标签。

示例：

```powershell
git tag v1.0.0
git push origin v1.0.0
```

自动构建环境使用 Node.js 20，并执行：

```powershell
npm ci
npm run build:win
```

构建产物会上传到 Actions 的 Artifacts 区域。

## 常见问题

### 端口被占用

如果提示端口已经被占用，可以：

```powershell
netstat -ano | findstr :1883
```

找到 PID 后，在任务管理器中确认对应进程，或者更换应用监听端口。

### MQTT 连接失败

检查：

- Broker 地址是否正确。
- 端口是否正确。
- 用户名和密码是否正确。
- Broker 是否允许当前客户端连接。
- Windows 防火墙是否拦截。

### UDP 广播没有收到

检查：

- 发送端和接收端是否在同一局域网。
- 接收端监听端口是否与发送端一致。
- 广播地址是否正确。
- Windows 防火墙是否允许 UDP。
- 是否需要使用具体网段广播地址，例如 `192.168.1.255`。

### HTTP 请求失败

检查：

- URL 是否以 `http://` 或 `https://` 开头。
- 目标服务是否可访问。
- 请求方法是否正确。
- Headers 是否完整。
- JSON Body 是否符合服务端要求。
- 服务端是否需要认证。

### Windows 提示应用不安全

未签名程序可能被 Windows Smart App Control 或 Defender 拦截。这通常表示系统无法确认发布者，不一定代表 Electron 构建失败。

正式发布建议：

- 使用可信任的 Windows 代码签名证书。
- 使用安装包或 portable 包。
- 不要直接分发 `win-unpacked` 目录中的未签名 exe。

## 维护建议

- 新增功能时同步维护 `doc/项目开发文件.md`。
- 每次修改在 `doc/项目修改记录.md` 中记录时间、内容和原因。
- 不要提交运行时密码、Token、证书和生产环境配置。
- 修改网络功能后优先进行本机回环测试，再进行局域网测试。
- 修改 IPC 后必须同时检查主进程、preload 和 renderer 三处。
