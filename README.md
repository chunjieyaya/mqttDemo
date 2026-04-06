# MQTT测试工具

一个功能完整的MQTT客户端和服务器测试工具，基于.NET 9.0开发。

## 项目结构

```
TestMqtt/
├── Client/                 # MQTT客户端（Windows Forms）
│   ├── MainFrom.cs        # 主窗体业务逻辑
│   ├── MainFrom.Designer.cs # UI设计
│   ├── MqttConfig.cs      # 配置类
│   └── Program.cs         # 程序入口
├── Service/                # MQTT服务器（控制台）
│   └── MqttServer/
│       └── Program.cs     # 服务器主程序
└── TestMqtt.sln           # 解决方案文件
```

## 功能特性

### 客户端功能

- **连接管理**
  - 连接/断开MQTT服务器
  - 支持配置服务器地址、端口、用户名、密码
  - 配置自动保存和加载

- **主题订阅**
  - 动态添加/删除订阅主题
  - 每个主题随机分配独特颜色
  - 订阅数量实时显示

- **消息发送**
  - 支持多种消息类型：纯文本、JSON、XML、二进制、十六进制
  - QoS级别设置（AtLeastOnce）
  - 发送结果反馈

- **消息日志**
  - 实时显示接收到的消息
  - 发送/接收消息类型区分显示
  - 主题颜色区分
  - 发送/接收消息颜色深浅区分
  - 错误消息红色显示
  - 系统消息蓝色显示

- **过滤功能**
  - 按主题过滤
  - 正则表达式过滤
  - 支持多个正则表达式（|分隔）

- **UI设计**
  - Material Design风格
  - 自定义标题栏
  - 状态栏显示连接状态、订阅数量、本机IP
  - 输入框白色背景带下划线

### 服务器功能

- 完整的MQTT 3.1.1协议支持
- 监听端口1883
- 客户端连接/断开事件记录
- 主题订阅/取消订阅记录
- 消息接收和转发
- 详细的控制台日志
- 优雅停止（Ctrl+C）

## 快速开始

### 环境要求

- .NET 9.0 SDK
- Windows操作系统（客户端）

### 编译和运行

#### 启动MQTT服务器

```powershell
cd Service\MqttServer
dotnet run
```

服务器将在 `localhost:1883` 启动。

#### 启动MQTT客户端

```powershell
cd Client
dotnet run
```

#### 完整解决方案编译

```powershell
dotnet build
```

## 使用说明

### 测试完整流程

1. **启动服务器**
   - 在一个终端中运行 `Service\MqttServer` 项目

2. **启动客户端**
   - 在另一个终端中运行 `Client` 项目

3. **连接到服务器**
   - 服务器地址：`localhost`
   - 端口：`1883`
   - 点击"连接"按钮

4. **添加订阅**
   - 点击"+ 添加订阅"按钮
   - 输入主题名称（如：`test/topic`）

5. **发送消息**
   - 在发送区域选择或输入主题
   - 选择消息类型
   - 输入消息内容
   - 点击"发送"按钮

6. **查看消息**
   - 在日志区域查看发送和接收的消息
   - 消息会显示类型（发送/接收）、主题、内容

## 公共MQTT服务器

如果不想运行本地服务器，可以使用以下公共测试服务器：

| 名称 | 地址 | 端口 |
|------|------|------|
| EMQX(国内) | broker-cn.emqx.io | 1883 |
| EMQX | broker.emqx.io | 1883 |
| Mosquitto | test.mosquitto.org | 1883 |
| HiveMQ | broker.hivemq.com | 1883 |

## 技术栈

- **.NET 9.0**
- **MQTTnet 3.1.2** - MQTT协议库
- **MaterialSkin.2** - Material Design UI控件

## 配置文件

客户端配置自动保存到：
```
Client\bin\Debug\net9.0-windows\mqttconfig.json
```

配置包括：
- 服务器地址
- 端口
- 用户名
- 密码
- 订阅主题列表

## 许可证

MIT License
