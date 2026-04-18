using MQTTnet;
using MQTTnet.Client;
using MQTTnet.Client.Options;
using System.Text;
using System.Text.RegularExpressions;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text.Json;

namespace TestMqtt;

public partial class MainFrom : Form
{
    private IMqttClient? _mqttClient;
    private bool _isConnected;
    private readonly List<SubscriptionItem> _subscriptions;
    private readonly List<LogMessage> _allMessages;
    private readonly object _logLock = new();
    private bool _isMaximized;
    private readonly Dictionary<string, Color> _topicColors;
    private readonly Random _random;
    private readonly Color[] _availableColors;

    [DllImport("user32.dll")]
    private static extern bool ReleaseCapture();

    [DllImport("user32.dll")]
    private static extern bool SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);

    private const int WM_NCLBUTTONDOWN = 0xA1;
    private const int HT_CAPTION = 0x2;

    /// <summary>
    /// 初始化主窗体实例
    /// </summary>
    public MainFrom()
    {
        AutoScaleMode = AutoScaleMode.Dpi;
        InitializeComponent();
        
        var iconPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app.ico");
        iconPath = Path.GetFullPath(iconPath);
        if (File.Exists(iconPath))
        {
            this.Icon = new Icon(iconPath);
        }
        
        _subscriptions = new List<SubscriptionItem>();
        _allMessages = new List<LogMessage>();
        _topicColors = new Dictionary<string, Color>();
        _random = new Random();
        _availableColors = new Color[]
        {
            Color.Red, Color.Orange, Color.Green, Color.Blue, Color.Purple,
            Color.Teal, Color.Brown, Color.DarkRed, Color.DarkOrange, Color.DarkGreen,
            Color.DarkBlue, Color.DarkMagenta, Color.DarkCyan, Color.Indigo, Color.Crimson
        };
        comboBoxFilterTopic.Items.Add("全部");
        comboBoxFilterTopic.SelectedIndex = 0;
        AddLog("系统", "MQTT测试工具已启动");
        
        LoadLocalIP();
        UpdateSubscriptionCount();

        AttachTextBoxEvents();
        AttachRegexTextBoxEvents();
        LoadConfig();
    }

    /// <summary>
    /// 为正则表达式文本框附加事件处理程序
    /// </summary>
    private void AttachRegexTextBoxEvents()
    {
        textBoxFilterRegex.KeyDown += TextBoxFilterRegex_KeyDown;
    }

    /// <summary>
    /// 处理正则表达式文本框的按键事件，支持Ctrl+V粘贴操作
    /// </summary>
    /// <param name="sender">事件发送者</param>
    /// <param name="e">按键事件参数</param>
    private void TextBoxFilterRegex_KeyDown(object? sender, KeyEventArgs e)
    {
        if (e.Control && e.KeyCode == Keys.V)
        {
            e.Handled = true;
            if (Clipboard.ContainsText())
            {
                string text = Clipboard.GetText().Trim();
                int selectionStart = textBoxFilterRegex.SelectionStart;
                string newText = textBoxFilterRegex.Text.Remove(selectionStart, textBoxFilterRegex.SelectionLength)
                    .Insert(selectionStart, text);
                textBoxFilterRegex.Text = newText;
                textBoxFilterRegex.SelectionStart = selectionStart + text.Length;
            }
        }
    }



    /// <summary>
    /// 重写窗口过程，处理粘贴消息以支持正则表达式文本框的粘贴操作
    /// </summary>
    /// <param name="m">窗口消息</param>
    protected override void WndProc(ref Message m)
    {
        const int WM_PASTE = 0x0302;
        
        if (m.Msg == WM_PASTE && ActiveControl == textBoxFilterRegex)
        {
            if (Clipboard.ContainsText())
            {
                string text = Clipboard.GetText().Trim();
                int selectionStart = textBoxFilterRegex.SelectionStart;
                string newText = textBoxFilterRegex.Text.Remove(selectionStart, textBoxFilterRegex.SelectionLength)
                    .Insert(selectionStart, text);
                textBoxFilterRegex.Text = newText;
                textBoxFilterRegex.SelectionStart = selectionStart + text.Length;
            }
            return;
        }
        
        base.WndProc(ref m);
    }

    /// <summary>
    /// 处理连接按钮点击事件，根据当前连接状态执行连接或断开操作
    /// </summary>
    /// <param name="sender">事件发送者</param>
    /// <param name="e">事件参数</param>
    private async void ButtonConnect_Click(object? sender, EventArgs e)
    {
        if (_isConnected)
        {
            await DisconnectAsync();
        }
        else
        {
            await ConnectAsync();
        }
    }

    /// <summary>
    /// 为文本框附加事件处理程序（预留方法）
    /// </summary>
    private void AttachTextBoxEvents()
    {
    }

    /// <summary>
    /// 处理连接菜单项点击事件
    /// </summary>
    /// <param name="sender">事件发送者</param>
    /// <param name="e">事件参数</param>
    private async void ConnectToolStripMenuItem_Click(object? sender, EventArgs e)
    {
        await ConnectAsync();
    }

    private async void DisconnectToolStripMenuItem_Click(object? sender, EventArgs e)
    {
        await DisconnectAsync();
    }

    private async Task ConnectAsync()
    {
        try
        {
            var server = textBoxServer.Text.Trim();
            if (string.IsNullOrEmpty(server))
            {
                MessageBox.Show("请输入服务器地址", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return;
            }

            if (!int.TryParse(textBoxPort.Text, out int port))
            {
                port = 1883;
            }

            var factory = new MqttFactory();
            _mqttClient = factory.CreateMqttClient();

            _mqttClient.UseConnectedHandler(e =>
            {
                _isConnected = true;
                UpdateConnectionUI(true);
                AddLog("系统", "已连接到MQTT服务器");
                SaveConfig();
                return Task.CompletedTask;
            });

            _mqttClient.UseDisconnectedHandler(e =>
            {
                _isConnected = false;
                UpdateConnectionUI(false);
                AddLog("系统", "与MQTT服务器断开连接");
                return Task.CompletedTask;
            });

            _mqttClient.UseApplicationMessageReceivedHandler(e =>
            {
                try
                {
                    string topic = e.ApplicationMessage.Topic;
                    string payload = string.Empty;
                    if (e.ApplicationMessage.Payload != null && e.ApplicationMessage.Payload.Length > 0)
                    {
                        try
                        {
                            payload = Encoding.UTF8.GetString(e.ApplicationMessage.Payload);
                        }
                        catch
                        {
                            payload = "[二进制数据]";
                        }
                    }

                    AddLog(topic, payload);
                }
                catch (Exception ex)
                {
                    AddLog("系统", $"处理接收到的消息时出错: {ex.Message}");
                }
                return Task.CompletedTask;
            });

            var optionsBuilder = new MqttClientOptionsBuilder()
                .WithClientId($"TestMqtt_{Guid.NewGuid():N}")
                .WithTcpServer(server, port);

            var username = textBoxUsername.Text.Trim();
            var password = textBoxPassword.Text.Trim();
            if (!string.IsNullOrEmpty(username))
            {
                optionsBuilder.WithCredentials(username, password);
            }

            var options = optionsBuilder.Build();

            AddLog("系统", $"正在连接到 {server}:{port}...");
            await _mqttClient.ConnectAsync(options);
        }
        catch (Exception ex)
        {
            MessageBox.Show($"连接失败: {ex.Message}", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            AddLog("系统", $"连接失败: {ex.Message}");
        }
    }

    private async Task DisconnectAsync()
    {
        try
        {
            if (_mqttClient != null && _isConnected)
            {
                AddLog("系统", "正在断开连接...");
                await _mqttClient.DisconnectAsync();
            }
        }
        catch (Exception ex)
        {
            MessageBox.Show($"断开连接失败: {ex.Message}", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private void UpdateConnectionUI(bool connected)
    {
        if (InvokeRequired)
        {
            Invoke(new Action<bool>(UpdateConnectionUI), connected);
            return;
        }

        buttonConnect.Text = connected ? "断开" : "连接";
        buttonConnect.BackColor = connected ? Color.LightCoral : Color.LightGreen;
        连接ToolStripMenuItem1.Enabled = !connected;
        断开连接ToolStripMenuItem.Enabled = connected;
        toolStripStatusLabelConnection.Text = connected ? "连接状态: 已连接" : "连接状态: 未连接";

        if (connected)
        {
            foreach (var sub in _subscriptions)
            {
                _ = SubscribeTopicAsync(sub.Topic);
            }
        }
    }

    private void LoadLocalIP()
    {
        try
        {
            var host = Dns.GetHostEntry(Dns.GetHostName());
            foreach (var ip in host.AddressList)
            {
                if (ip.AddressFamily == AddressFamily.InterNetwork)
                {
                    toolStripStatusLabelIP.Text = $"本机IP: {ip}";
                    return;
                }
            }
            toolStripStatusLabelIP.Text = "本机IP: 未找到";
        }
        catch
        {
            toolStripStatusLabelIP.Text = "本机IP: 获取失败";
        }
    }

    private void UpdateSubscriptionCount()
    {
        toolStripStatusLabelSubscriptions.Text = $"订阅数量: {_subscriptions.Count}";
    }

    private void PanelTitleBar_MouseDown(object? sender, MouseEventArgs e)
    {
        if (e.Button == MouseButtons.Left)
        {
            ReleaseCapture();
            SendMessage(Handle, WM_NCLBUTTONDOWN, HT_CAPTION, 0);
        }
    }

    private void ButtonMinimize_Click(object? sender, EventArgs e)
    {
        WindowState = FormWindowState.Minimized;
    }

    private void ButtonMaximize_Click(object? sender, EventArgs e)
    {
        if (_isMaximized)
        {
            WindowState = FormWindowState.Normal;
            _isMaximized = false;
        }
        else
        {
            WindowState = FormWindowState.Maximized;
            _isMaximized = true;
        }
    }

    private void ButtonClose_Click(object? sender, EventArgs e)
    {
        Close();
    }

    private void ButtonAddSubscription_Click(object? sender, EventArgs e)
    {
        var topic = "test/topic";
        using var dialog = new Form
        {
            Text = "添加订阅",
            Size = new Size(400, 150),
            StartPosition = FormStartPosition.CenterParent,
            FormBorderStyle = FormBorderStyle.FixedDialog,
            MaximizeBox = false,
            MinimizeBox = false
        };

        var label = new Label
        {
            Text = "主题:",
            Location = new Point(20, 20),
            Size = new Size(60, 23)
        };

        var textBox = new TextBox
        {
            Text = topic,
            Location = new Point(90, 20),
            Size = new Size(280, 23)
        };

        var buttonOk = new Button
        {
            Text = "确定",
            DialogResult = DialogResult.OK,
            Location = new Point(170, 70),
            Size = new Size(80, 30)
        };

        var buttonCancel = new Button
        {
            Text = "取消",
            DialogResult = DialogResult.Cancel,
            Location = new Point(270, 70),
            Size = new Size(80, 30)
        };

        dialog.Controls.AddRange(new Control[] { label, textBox, buttonOk, buttonCancel });
        dialog.AcceptButton = buttonOk;
        dialog.CancelButton = buttonCancel;

        if (dialog.ShowDialog(this) == DialogResult.OK)
        {
            topic = textBox.Text.Trim();
            if (!string.IsNullOrEmpty(topic))
            {
                AddSubscription(topic);
            }
        }
    }

    private void AddSubscription(string topic)
    {
        var item = new SubscriptionItem(topic, this);
        _subscriptions.Add(item);
        flowLayoutPanelSubscriptions.Controls.Add(item.Panel);

        comboBoxFilterTopic.Items.Add(topic);
        comboBoxPublishTopic.Items.Add(topic);

        UpdateSubscriptionCount();

        if (_isConnected)
        {
            _ = SubscribeTopicAsync(topic);
        }
    }

    internal async Task SubscribeTopicAsync(string topic)
    {
        if (_mqttClient == null || !_isConnected)
            return;

        try
        {
            await _mqttClient.SubscribeAsync(new MqttTopicFilterBuilder()
                .WithTopic(topic)
                .WithQualityOfServiceLevel(MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce)
                .Build());
            AddLog("系统", $"已订阅主题: {topic}");
        }
        catch (Exception ex)
        {
            MessageBox.Show($"订阅失败: {ex.Message}", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            AddLog("系统", $"订阅主题 {topic} 失败: {ex.Message}");
        }
    }

    internal async Task UnsubscribeTopicAsync(string topic)
    {
        if (_mqttClient == null || !_isConnected)
            return;

        try
        {
            await _mqttClient.UnsubscribeAsync(topic);
            AddLog("系统", $"已取消订阅主题: {topic}");
        }
        catch (Exception ex)
        {
            MessageBox.Show($"取消订阅失败: {ex.Message}", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    internal void RemoveSubscription(string topic, Control panel)
    {
        var item = _subscriptions.FirstOrDefault(s => s.Topic == topic);
        if (item != null)
        {
            _subscriptions.Remove(item);
            flowLayoutPanelSubscriptions.Controls.Remove(panel);
            panel.Dispose();

            comboBoxFilterTopic.Items.Remove(topic);
            comboBoxPublishTopic.Items.Remove(topic);

            UpdateSubscriptionCount();

            if (_isConnected)
            {
                _ = UnsubscribeTopicAsync(topic);
            }
        }
    }

    private async void ButtonPublish_Click(object? sender, EventArgs e)
    {
        if (_mqttClient == null || !_isConnected)
        {
            MessageBox.Show("请先连接到MQTT服务器", "提示", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        var topic = comboBoxPublishTopic.Text.Trim();
        var message = textBoxPublishMessage.Text;

        if (string.IsNullOrEmpty(topic))
        {
            MessageBox.Show("请输入主题", "提示", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        try
        {
            byte[] payload;
            var selectedType = comboBoxPublishType.SelectedIndex;

            switch (selectedType)
            {
                case 0:
                case 1:
                case 2:
                    payload = Encoding.UTF8.GetBytes(message);
                    break;
                case 3:
                    payload = Convert.FromBase64String(message);
                    break;
                case 4:
                    payload = HexStringToByteArray(message);
                    break;
                default:
                    payload = Encoding.UTF8.GetBytes(message);
                    break;
            }

            var applicationMessage = new MqttApplicationMessageBuilder()
                .WithTopic(topic)
                .WithPayload(payload)
                .WithQualityOfServiceLevel(MQTTnet.Protocol.MqttQualityOfServiceLevel.AtLeastOnce)
                .Build();

            var result = await _mqttClient.PublishAsync(applicationMessage);
            if (result.ReasonCode == MQTTnet.Client.Publishing.MqttClientPublishReasonCode.Success)
            {
                AddLog(topic, message, true);
            }
            else
            {
                AddLog("系统", $"发送失败: {result.ReasonCode}");
                MessageBox.Show($"发送失败: {result.ReasonCode}", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
        catch (FormatException ex)
        {
            var typeName = comboBoxPublishType.SelectedItem?.ToString() ?? "未知";
            if (typeName == "二进制")
            {
                MessageBox.Show("二进制数据格式错误，请输入有效的Base64字符串", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            else if (typeName == "十六进制")
            {
                MessageBox.Show("十六进制数据格式错误，请输入有效的十六进制字符串（例如：A1B2C3）", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            else
            {
                MessageBox.Show($"数据格式错误: {ex.Message}", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
        catch (Exception ex)
        {
            MessageBox.Show($"发送失败: {ex.Message}", "错误", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private byte[] HexStringToByteArray(string hex)
    {
        hex = hex.Replace(" ", "").Replace("-", "").Replace("0x", "").Replace("0X", "");
        if (hex.Length % 2 != 0)
        {
            throw new FormatException("十六进制字符串长度必须是偶数");
        }

        byte[] bytes = new byte[hex.Length / 2];
        for (int i = 0; i < bytes.Length; i++)
        {
            bytes[i] = Convert.ToByte(hex.Substring(i * 2, 2), 16);
        }
        return bytes;
    }

    private void AddLog(string topic, string message, bool isSent = false)
    {
        var logMessage = new LogMessage(DateTime.Now, topic, message, isSent);
        lock (_logLock)
        {
            _allMessages.Add(logMessage);
        }

        if (InvokeRequired)
        {
            Invoke(new Action<LogMessage>(AppendLogToUI), logMessage);
        }
        else
        {
            AppendLogToUI(logMessage);
        }
    }

    private void AppendLogToUI(LogMessage logMessage)
    {
        if (ShouldDisplayMessage(logMessage))
        {
            var color = GetMessageColor(logMessage.Topic, logMessage.Message, logMessage.IsSent);
            richTextBoxLogs.SelectionStart = richTextBoxLogs.TextLength;
            richTextBoxLogs.SelectionLength = 0;
            richTextBoxLogs.SelectionColor = color;
            
            var typeLabel = logMessage.IsSent ? "发送" : "接收";
            richTextBoxLogs.AppendText($"[{logMessage.Time:HH:mm:ss.fff}] [{typeLabel}] [{logMessage.Topic}] {logMessage.Message}{Environment.NewLine}");
            richTextBoxLogs.SelectionColor = richTextBoxLogs.ForeColor;
            richTextBoxLogs.ScrollToCaret();
        }
    }

    private bool ShouldDisplayMessage(LogMessage logMessage)
    {
        var selectedTopic = comboBoxFilterTopic.SelectedItem?.ToString() ?? "全部";
        if (selectedTopic != "全部" && logMessage.Topic != selectedTopic)
        {
            return false;
        }

        var regexText = textBoxFilterRegex.Text.Trim();
        if (!string.IsNullOrEmpty(regexText))
        {
            var patterns = regexText.Split('|');
            bool match = false;
            foreach (var pattern in patterns)
            {
                try
                {
                    var trimmedPattern = pattern.Trim();
                    if (string.IsNullOrEmpty(trimmedPattern))
                        continue;

                    if (Regex.IsMatch(logMessage.Message, trimmedPattern) || Regex.IsMatch(logMessage.Topic, trimmedPattern))
                    {
                        match = true;
                        break;
                    }
                }
                catch
                {
                }
            }

            if (!match)
                return false;
        }

        return true;
    }

    private Color GetTopicColor(string topic)
    {
        if (string.IsNullOrEmpty(topic))
        {
            return Color.Black;
        }

        if (_topicColors.TryGetValue(topic, out var color))
        {
            return color;
        }

        color = _availableColors[_random.Next(_availableColors.Length)];
        _topicColors[topic] = color;
        return color;
    }

    private Color GetMessageColor(string topic, string message, bool isSent = false)
    {
        if (topic == "系统" && (message.Contains("失败") || message.Contains("错误") || message.Contains("异常")))
        {
            return Color.Red;
        }

        if (topic == "发送")
        {
            return Color.Green;
        }

        if (topic == "系统")
        {
            return Color.Blue;
        }

        var baseColor = GetTopicColor(topic);
        if (isSent)
        {
            return baseColor;
        }
        else
        {
            return ControlPaint.Dark(baseColor, 0.2f);
        }
    }

    private void TextBoxFilterRegex_TextChanged(object? sender, EventArgs e)
    {
        RefreshLogs();
    }

    private void ButtonClearLogs_Click(object? sender, EventArgs e)
    {
        lock (_logLock)
        {
            // 清空显示的同时清空内存日志，避免修改过滤条件后旧日志再次被刷回界面。
            _allMessages.Clear();
        }

        richTextBoxLogs.Clear();
    }

    private void RefreshLogs()
    {
        richTextBoxLogs.Clear();
        List<LogMessage> messages;
        lock (_logLock)
        {
            messages = new List<LogMessage>(_allMessages);
        }

        foreach (var msg in messages)
        {
            if (ShouldDisplayMessage(msg))
            {
                var color = GetMessageColor(msg.Topic, msg.Message, msg.IsSent);
                richTextBoxLogs.SelectionStart = richTextBoxLogs.TextLength;
                richTextBoxLogs.SelectionLength = 0;
                richTextBoxLogs.SelectionColor = color;
                
                var typeLabel = msg.IsSent ? "发送" : "接收";
                richTextBoxLogs.AppendText($"[{msg.Time:HH:mm:ss.fff}] [{typeLabel}] [{msg.Topic}] {msg.Message}{Environment.NewLine}");
                richTextBoxLogs.SelectionColor = richTextBoxLogs.ForeColor;
            }
        }
        richTextBoxLogs.ScrollToCaret();
    }

    private async void MainFrom_FormClosing(object? sender, FormClosingEventArgs e)
    {
        SaveConfig();
        await DisconnectAsync();
    }

    private string GetConfigFilePath()
    {
        var appDirectory = AppDomain.CurrentDomain.BaseDirectory;
        return Path.Combine(appDirectory, "mqttconfig.json");
    }

    private void SaveConfig()
    {
        try
        {
            var config = new MqttConfig
            {
                Server = textBoxServer.Text.Trim(),
                Port = int.TryParse(textBoxPort.Text, out int port) ? port : 1883,
                Username = textBoxUsername.Text.Trim(),
                Password = textBoxPassword.Text.Trim(),
                Subscriptions = _subscriptions.Select(s => s.Topic).ToList()
            };

            var options = new JsonSerializerOptions
            {
                WriteIndented = true
            };

            var json = JsonSerializer.Serialize(config, options);
            File.WriteAllText(GetConfigFilePath(), json);
            AddLog("系统", "配置已保存");
        }
        catch (Exception ex)
        {
            AddLog("系统", $"保存配置失败: {ex.Message}");
        }
    }

    private void LoadConfig()
    {
        try
        {
            var configPath = GetConfigFilePath();
            if (!File.Exists(configPath))
            {
                return;
            }

            var json = File.ReadAllText(configPath);
            var config = JsonSerializer.Deserialize<MqttConfig>(json);

            if (config != null)
            {
                textBoxServer.Text = config.Server;
                textBoxPort.Text = config.Port.ToString();
                textBoxUsername.Text = config.Username;
                textBoxPassword.Text = config.Password;

                foreach (var topic in config.Subscriptions)
                {
                    AddSubscription(topic);
                }

                AddLog("系统", "配置已加载");
            }
        }
        catch (Exception ex)
        {
            AddLog("系统", $"加载配置失败: {ex.Message}");
        }
    }

    private class LogMessage
    {
        public DateTime Time { get; }
        public string Topic { get; }
        public string Message { get; }
        public bool IsSent { get; }

        public LogMessage(DateTime time, string topic, string message, bool isSent = false)
        {
            Time = time;
            Topic = topic;
            Message = message;
            IsSent = isSent;
        }
    }

    private class SubscriptionItem
    {
        public string Topic { get; }
        public Panel Panel { get; }
        private readonly MainFrom _parent;

        public SubscriptionItem(string topic, MainFrom parent)
        {
            Topic = topic;
            _parent = parent;
            Panel = CreatePanel();
        }

        private Panel CreatePanel()
        {
            var panel = new Panel
            {
                Size = new Size(320, 40),
                Margin = new Padding(5)
            };

            var label = new Label
            {
                Text = Topic,
                Location = new Point(10, 10),
                Size = new Size(220, 20),
                AutoEllipsis = true
            };

            var button = new Button
            {
                Text = "删除",
                Location = new Point(240, 5),
                Size = new Size(70, 30)
            };

            button.Click += (s, e) => _parent.RemoveSubscription(Topic, Panel);

            panel.Controls.AddRange(new Control[] { label, button });
            return panel;
        }
    }

   
}
