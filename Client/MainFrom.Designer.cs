using MaterialSkin.Controls;

namespace TestMqtt;

partial class MainFrom
{
    private System.ComponentModel.IContainer components = null;

    protected override void Dispose(bool disposing)
    {
        if (disposing && (components != null))
        {
            components.Dispose();
        }
        base.Dispose(disposing);
    }

    #region Windows Form Designer generated code

    private void InitializeComponent()
    {
        menuStrip1 = new MenuStrip();
        连接ToolStripMenuItem = new ToolStripMenuItem();
        连接ToolStripMenuItem1 = new ToolStripMenuItem();
        断开连接ToolStripMenuItem = new ToolStripMenuItem();
        设置ToolStripMenuItem = new ToolStripMenuItem();
        关于ToolStripMenuItem = new ToolStripMenuItem();
        splitContainer1 = new SplitContainer();
        panelLeft = new Panel();
        groupBoxSubscriptions = new GroupBox();
        flowLayoutPanelSubscriptions = new FlowLayoutPanel();
        buttonAddSubscription = new MaterialButton();
        groupBoxConnection = new GroupBox();
        panelPortUnderline = new Panel();
        panelUsernameUnderline = new Panel();
        panelPasswordUnderline = new Panel();
        panelServerUnderline = new Panel();
        buttonConnect = new MaterialButton();
        textBoxPassword = new TextBox();
        labelPassword = new Label();
        textBoxUsername = new TextBox();
        labelUsername = new Label();
        textBoxPort = new TextBox();
        labelPort = new Label();
        textBoxServer = new TextBox();
        labelServer = new Label();
        panelRight = new Panel();
        groupBoxPublish = new GroupBox();
        comboBoxPublishTopic = new ComboBox();
        labelPublishTopic = new Label();
        comboBoxPublishType = new ComboBox();
        labelPublishType = new Label();
        textBoxPublishMessage = new MaterialMultiLineTextBox();
        labelPublishMessage = new Label();
        buttonPublish = new MaterialButton();
        groupBoxLogs = new GroupBox();
        richTextBoxLogs = new RichTextBox();
        groupBoxFilter = new GroupBox();
        comboBoxFilterTopic = new ComboBox();
        labelFilterTopic = new Label();
        textBoxFilterRegex = new MaterialTextBox();
        labelFilterRegex = new Label();
        statusStrip1 = new StatusStrip();
        toolStripStatusLabelConnection = new ToolStripStatusLabel();
        toolStripStatusLabelSubscriptions = new ToolStripStatusLabel();
        toolStripStatusLabelIP = new ToolStripStatusLabel();
        panelTitleBar = new Panel();
        buttonMinimize = new MaterialButton();
        buttonMaximize = new MaterialButton();
        buttonClose = new MaterialButton();
        labelTitle = new Label();
        menuStrip1.SuspendLayout();
        ((System.ComponentModel.ISupportInitialize)splitContainer1).BeginInit();
        splitContainer1.Panel1.SuspendLayout();
        splitContainer1.Panel2.SuspendLayout();
        splitContainer1.SuspendLayout();
        panelLeft.SuspendLayout();
        groupBoxSubscriptions.SuspendLayout();
        groupBoxConnection.SuspendLayout();
        panelRight.SuspendLayout();
        groupBoxPublish.SuspendLayout();
        groupBoxLogs.SuspendLayout();
        groupBoxFilter.SuspendLayout();
        statusStrip1.SuspendLayout();
        panelTitleBar.SuspendLayout();
        SuspendLayout();
        // 
        // menuStrip1
        // 
        menuStrip1.Items.AddRange(new ToolStripItem[] { 连接ToolStripMenuItem, 设置ToolStripMenuItem, 关于ToolStripMenuItem });
        menuStrip1.Location = new Point(3, 40);
        menuStrip1.Name = "menuStrip1";
        menuStrip1.Size = new Size(1194, 25);
        menuStrip1.TabIndex = 1;
        menuStrip1.Text = "menuStrip1";
        // 
        // 连接ToolStripMenuItem
        // 
        连接ToolStripMenuItem.DropDownItems.AddRange(new ToolStripItem[] { 连接ToolStripMenuItem1, 断开连接ToolStripMenuItem });
        连接ToolStripMenuItem.Name = "连接ToolStripMenuItem";
        连接ToolStripMenuItem.Size = new Size(44, 21);
        连接ToolStripMenuItem.Text = "连接";
        // 
        // 连接ToolStripMenuItem1
        // 
        连接ToolStripMenuItem1.Name = "连接ToolStripMenuItem1";
        连接ToolStripMenuItem1.Size = new Size(136, 22);
        连接ToolStripMenuItem1.Text = "连接服务器";
        连接ToolStripMenuItem1.Click += ConnectToolStripMenuItem_Click;
        // 
        // 断开连接ToolStripMenuItem
        // 
        断开连接ToolStripMenuItem.Name = "断开连接ToolStripMenuItem";
        断开连接ToolStripMenuItem.Size = new Size(136, 22);
        断开连接ToolStripMenuItem.Text = "断开连接";
        断开连接ToolStripMenuItem.Click += DisconnectToolStripMenuItem_Click;
        // 
        // 设置ToolStripMenuItem
        // 
        设置ToolStripMenuItem.Name = "设置ToolStripMenuItem";
        设置ToolStripMenuItem.Size = new Size(44, 21);
        设置ToolStripMenuItem.Text = "设置";
        // 
        // 关于ToolStripMenuItem
        // 
        关于ToolStripMenuItem.Name = "关于ToolStripMenuItem";
        关于ToolStripMenuItem.Size = new Size(44, 21);
        关于ToolStripMenuItem.Text = "关于";
        // 
        // splitContainer1
        // 
        splitContainer1.Dock = DockStyle.Fill;
        splitContainer1.Location = new Point(3, 65);
        splitContainer1.Name = "splitContainer1";
        // 
        // splitContainer1.Panel1
        // 
        splitContainer1.Panel1.Controls.Add(panelLeft);
        // 
        // splitContainer1.Panel2
        // 
        splitContainer1.Panel2.Controls.Add(panelRight);
        splitContainer1.Size = new Size(1194, 610);
        splitContainer1.SplitterDistance = 350;
        splitContainer1.TabIndex = 2;
        // 
        // panelLeft
        // 
        panelLeft.Controls.Add(groupBoxSubscriptions);
        panelLeft.Controls.Add(groupBoxConnection);
        panelLeft.Dock = DockStyle.Fill;
        panelLeft.Location = new Point(0, 0);
        panelLeft.Name = "panelLeft";
        panelLeft.Size = new Size(350, 610);
        panelLeft.TabIndex = 0;
        // 
        // groupBoxSubscriptions
        // 
        groupBoxSubscriptions.Controls.Add(flowLayoutPanelSubscriptions);
        groupBoxSubscriptions.Controls.Add(buttonAddSubscription);
        groupBoxSubscriptions.Dock = DockStyle.Fill;
        groupBoxSubscriptions.Location = new Point(0, 236);
        groupBoxSubscriptions.Name = "groupBoxSubscriptions";
        groupBoxSubscriptions.Size = new Size(350, 374);
        groupBoxSubscriptions.TabIndex = 1;
        groupBoxSubscriptions.TabStop = false;
        groupBoxSubscriptions.Text = "订阅主题";
        // 
        // flowLayoutPanelSubscriptions
        // 
        flowLayoutPanelSubscriptions.AutoScroll = true;
        flowLayoutPanelSubscriptions.Dock = DockStyle.Fill;
        flowLayoutPanelSubscriptions.FlowDirection = FlowDirection.TopDown;
        flowLayoutPanelSubscriptions.Location = new Point(3, 55);
        flowLayoutPanelSubscriptions.Name = "flowLayoutPanelSubscriptions";
        flowLayoutPanelSubscriptions.Size = new Size(344, 316);
        flowLayoutPanelSubscriptions.TabIndex = 1;
        flowLayoutPanelSubscriptions.WrapContents = false;
        // 
        // buttonAddSubscription
        // 
        buttonAddSubscription.AutoSizeMode = AutoSizeMode.GrowAndShrink;
        buttonAddSubscription.Density = MaterialButton.MaterialButtonDensity.Default;
        buttonAddSubscription.Depth = 0;
        buttonAddSubscription.Dock = DockStyle.Top;
        buttonAddSubscription.HighEmphasis = true;
        buttonAddSubscription.Icon = null;
        buttonAddSubscription.Location = new Point(3, 19);
        buttonAddSubscription.Margin = new Padding(4, 6, 4, 6);
        buttonAddSubscription.MouseState = MaterialSkin.MouseState.HOVER;
        buttonAddSubscription.Name = "buttonAddSubscription";
        buttonAddSubscription.NoAccentTextColor = Color.Empty;
        buttonAddSubscription.Size = new Size(344, 36);
        buttonAddSubscription.TabIndex = 0;
        buttonAddSubscription.Text = "+ 添加订阅";
        buttonAddSubscription.Type = MaterialButton.MaterialButtonType.Contained;
        buttonAddSubscription.UseAccentColor = false;
        buttonAddSubscription.UseVisualStyleBackColor = true;
        buttonAddSubscription.Click += ButtonAddSubscription_Click;
        // 
        // groupBoxConnection
        // 
        groupBoxConnection.Controls.Add(panelPortUnderline);
        groupBoxConnection.Controls.Add(panelUsernameUnderline);
        groupBoxConnection.Controls.Add(panelPasswordUnderline);
        groupBoxConnection.Controls.Add(panelServerUnderline);
        groupBoxConnection.Controls.Add(buttonConnect);
        groupBoxConnection.Controls.Add(textBoxPassword);
        groupBoxConnection.Controls.Add(labelPassword);
        groupBoxConnection.Controls.Add(textBoxUsername);
        groupBoxConnection.Controls.Add(labelUsername);
        groupBoxConnection.Controls.Add(textBoxPort);
        groupBoxConnection.Controls.Add(labelPort);
        groupBoxConnection.Controls.Add(textBoxServer);
        groupBoxConnection.Controls.Add(labelServer);
        groupBoxConnection.Dock = DockStyle.Top;
        groupBoxConnection.Location = new Point(0, 0);
        groupBoxConnection.Name = "groupBoxConnection";
        groupBoxConnection.Size = new Size(350, 236);
        groupBoxConnection.TabIndex = 0;
        groupBoxConnection.TabStop = false;
        groupBoxConnection.Text = "连接信息";
        // 
        // panelPortUnderline
        // 
        panelPortUnderline.BackColor = Color.Gray;
        panelPortUnderline.Location = new Point(53, 89);
        panelPortUnderline.Name = "panelPortUnderline";
        panelPortUnderline.Size = new Size(270, 2);
        panelPortUnderline.TabIndex = 13;
        // 
        // panelUsernameUnderline
        // 
        panelUsernameUnderline.BackColor = Color.Gray;
        panelUsernameUnderline.Location = new Point(53, 122);
        panelUsernameUnderline.Name = "panelUsernameUnderline";
        panelUsernameUnderline.Size = new Size(270, 2);
        panelUsernameUnderline.TabIndex = 12;
        // 
        // panelPasswordUnderline
        // 
        panelPasswordUnderline.BackColor = Color.Gray;
        panelPasswordUnderline.Location = new Point(53, 156);
        panelPasswordUnderline.Name = "panelPasswordUnderline";
        panelPasswordUnderline.Size = new Size(270, 2);
        panelPasswordUnderline.TabIndex = 11;
        // 
        // panelServerUnderline
        // 
        panelServerUnderline.BackColor = Color.Gray;
        panelServerUnderline.Location = new Point(55, 52);
        panelServerUnderline.Name = "panelServerUnderline";
        panelServerUnderline.Size = new Size(270, 2);
        panelServerUnderline.TabIndex = 10;
        // 
        // buttonConnect
        // 
        buttonConnect.AutoSizeMode = AutoSizeMode.GrowAndShrink;
        buttonConnect.Density = MaterialButton.MaterialButtonDensity.Default;
        buttonConnect.Depth = 0;
        buttonConnect.HighEmphasis = true;
        buttonConnect.Icon = null;
        buttonConnect.Location = new Point(6, 184);
        buttonConnect.Margin = new Padding(4, 6, 4, 6);
        buttonConnect.MouseState = MaterialSkin.MouseState.HOVER;
        buttonConnect.Name = "buttonConnect";
        buttonConnect.NoAccentTextColor = Color.Empty;
        buttonConnect.Size = new Size(64, 36);
        buttonConnect.TabIndex = 9;
        buttonConnect.Text = "连接";
        buttonConnect.Type = MaterialButton.MaterialButtonType.Contained;
        buttonConnect.UseAccentColor = false;
        buttonConnect.UseVisualStyleBackColor = true;
        buttonConnect.Click += ButtonConnect_Click;
        // 
        // textBoxPassword
        // 
        textBoxPassword.BorderStyle = BorderStyle.None;
        textBoxPassword.Font = new Font("Microsoft Sans Serif", 12F);
        textBoxPassword.Location = new Point(53, 131);
        textBoxPassword.Name = "textBoxPassword";
        textBoxPassword.PasswordChar = '*';
        textBoxPassword.Size = new Size(270, 19);
        textBoxPassword.TabIndex = 7;
        // 
        // labelPassword
        // 
        labelPassword.AutoSize = true;
        labelPassword.Location = new Point(10, 134);
        labelPassword.Name = "labelPassword";
        labelPassword.Size = new Size(35, 17);
        labelPassword.TabIndex = 6;
        labelPassword.Text = "密码:";
        // 
        // textBoxUsername
        // 
        textBoxUsername.BorderStyle = BorderStyle.None;
        textBoxUsername.Font = new Font("Microsoft Sans Serif", 12F);
        textBoxUsername.Location = new Point(53, 97);
        textBoxUsername.Name = "textBoxUsername";
        textBoxUsername.Size = new Size(270, 19);
        textBoxUsername.TabIndex = 5;
        // 
        // labelUsername
        // 
        labelUsername.AutoSize = true;
        labelUsername.Location = new Point(6, 97);
        labelUsername.Name = "labelUsername";
        labelUsername.Size = new Size(35, 17);
        labelUsername.TabIndex = 4;
        labelUsername.Text = "用户:";
        // 
        // textBoxPort
        // 
        textBoxPort.BorderStyle = BorderStyle.None;
        textBoxPort.Font = new Font("Microsoft Sans Serif", 12F);
        textBoxPort.Location = new Point(53, 64);
        textBoxPort.Name = "textBoxPort";
        textBoxPort.Size = new Size(270, 19);
        textBoxPort.TabIndex = 3;
        textBoxPort.Text = "1883";
        // 
        // labelPort
        // 
        labelPort.AutoSize = true;
        labelPort.Location = new Point(10, 66);
        labelPort.Name = "labelPort";
        labelPort.Size = new Size(35, 17);
        labelPort.TabIndex = 2;
        labelPort.Text = "端口:";
        // 
        // textBoxServer
        // 
        textBoxServer.BackColor = Color.White;
        textBoxServer.BorderStyle = BorderStyle.FixedSingle;
        textBoxServer.Font = new Font("Microsoft Sans Serif", 12F);
        textBoxServer.Location = new Point(53, 27);
        textBoxServer.Name = "textBoxServer";
        textBoxServer.Size = new Size(270, 26);
        textBoxServer.TabIndex = 1;
        textBoxServer.Text = "localhost";
        // 
        // labelServer
        // 
        labelServer.AutoSize = true;
        labelServer.Location = new Point(0, 29);
        labelServer.Name = "labelServer";
        labelServer.Size = new Size(47, 17);
        labelServer.TabIndex = 0;
        labelServer.Text = "服务器:";
        // 
        // panelRight
        // 
        panelRight.Controls.Add(groupBoxLogs);
        panelRight.Controls.Add(groupBoxFilter);
        panelRight.Controls.Add(groupBoxPublish);
        panelRight.Dock = DockStyle.Fill;
        panelRight.Location = new Point(0, 0);
        panelRight.Name = "panelRight";
        panelRight.Size = new Size(840, 610);
        panelRight.TabIndex = 0;
        // 
        // groupBoxPublish
        // 
        groupBoxPublish.Controls.Add(comboBoxPublishTopic);
        groupBoxPublish.Controls.Add(comboBoxPublishType);
        groupBoxPublish.Controls.Add(labelPublishType);
        groupBoxPublish.Controls.Add(textBoxPublishMessage);
        groupBoxPublish.Controls.Add(labelPublishMessage);
        groupBoxPublish.Controls.Add(buttonPublish);
        groupBoxPublish.Controls.Add(labelPublishTopic);
        groupBoxPublish.Dock = DockStyle.Bottom;
        groupBoxPublish.Location = new Point(0, 460);
        groupBoxPublish.Name = "groupBoxPublish";
        groupBoxPublish.Size = new Size(840, 150);
        groupBoxPublish.TabIndex = 2;
        groupBoxPublish.TabStop = false;
        groupBoxPublish.Text = "发送消息";
        // 
        // comboBoxPublishTopic
        // 
        comboBoxPublishTopic.FormattingEnabled = true;
        comboBoxPublishTopic.Location = new Point(70, 25);
        comboBoxPublishTopic.Name = "comboBoxPublishTopic";
        comboBoxPublishTopic.Size = new Size(300, 25);
        comboBoxPublishTopic.TabIndex = 0;
        // 
        // labelPublishTopic
        // 
        labelPublishTopic.AutoSize = true;
        labelPublishTopic.Location = new Point(10, 28);
        labelPublishTopic.Name = "labelPublishTopic";
        labelPublishTopic.Size = new Size(35, 17);
        labelPublishTopic.TabIndex = 1;
        labelPublishTopic.Text = "主题:";
        // 
        // comboBoxPublishType
        // 
        comboBoxPublishType.DropDownStyle = ComboBoxStyle.DropDownList;
        comboBoxPublishType.FormattingEnabled = true;
        comboBoxPublishType.Items.AddRange(new object[] { "纯文本", "JSON", "XML", "二进制", "十六进制" });
        comboBoxPublishType.Location = new Point(440, 25);
        comboBoxPublishType.Name = "comboBoxPublishType";
        comboBoxPublishType.Size = new Size(120, 25);
        comboBoxPublishType.TabIndex = 2;
        // 
        // labelPublishType
        // 
        labelPublishType.AutoSize = true;
        labelPublishType.Location = new Point(380, 28);
        labelPublishType.Name = "labelPublishType";
        labelPublishType.Size = new Size(35, 17);
        labelPublishType.TabIndex = 3;
        labelPublishType.Text = "类型:";
        // 
        // textBoxPublishMessage
        // 
        textBoxPublishMessage.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        textBoxPublishMessage.BackColor = Color.FromArgb(255, 255, 255);
        textBoxPublishMessage.BorderStyle = BorderStyle.None;
        textBoxPublishMessage.Depth = 0;
        textBoxPublishMessage.Font = new Font("Microsoft Sans Serif", 16F, FontStyle.Regular, GraphicsUnit.Pixel);
        textBoxPublishMessage.ForeColor = Color.FromArgb(222, 0, 0, 0);
        textBoxPublishMessage.Location = new Point(70, 60);
        textBoxPublishMessage.MaxLength = 32767;
        textBoxPublishMessage.MouseState = MaterialSkin.MouseState.OUT;
        textBoxPublishMessage.Name = "textBoxPublishMessage";
        textBoxPublishMessage.Size = new Size(656, 50);
        textBoxPublishMessage.TabIndex = 4;
        textBoxPublishMessage.Text = "";
        // 
        // labelPublishMessage
        // 
        labelPublishMessage.AutoSize = true;
        labelPublishMessage.Location = new Point(10, 63);
        labelPublishMessage.Name = "labelPublishMessage";
        labelPublishMessage.Size = new Size(35, 17);
        labelPublishMessage.TabIndex = 5;
        labelPublishMessage.Text = "消息:";
        // 
        // buttonPublish
        // 
        buttonPublish.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        buttonPublish.AutoSizeMode = AutoSizeMode.GrowAndShrink;
        buttonPublish.Density = MaterialButton.MaterialButtonDensity.Default;
        buttonPublish.Depth = 0;
        buttonPublish.HighEmphasis = true;
        buttonPublish.Icon = null;
        buttonPublish.Location = new Point(736, 60);
        buttonPublish.Margin = new Padding(4, 6, 4, 6);
        buttonPublish.MouseState = MaterialSkin.MouseState.HOVER;
        buttonPublish.Name = "buttonPublish";
        buttonPublish.NoAccentTextColor = Color.Empty;
        buttonPublish.Size = new Size(64, 36);
        buttonPublish.TabIndex = 6;
        buttonPublish.Text = "发送";
        buttonPublish.Type = MaterialButton.MaterialButtonType.Contained;
        buttonPublish.UseAccentColor = false;
        buttonPublish.UseVisualStyleBackColor = true;
        buttonPublish.Click += ButtonPublish_Click;
        // 
        // groupBoxLogs
        // 
        groupBoxLogs.Controls.Add(richTextBoxLogs);
        groupBoxLogs.Dock = DockStyle.Fill;
        groupBoxLogs.Location = new Point(0, 60);
        groupBoxLogs.Name = "groupBoxLogs";
        groupBoxLogs.Size = new Size(840, 400);
        groupBoxLogs.TabIndex = 1;
        groupBoxLogs.TabStop = false;
        groupBoxLogs.Text = "消息日志";
        // 
        // richTextBoxLogs
        // 
        richTextBoxLogs.Dock = DockStyle.Fill;
        richTextBoxLogs.Location = new Point(3, 19);
        richTextBoxLogs.Name = "richTextBoxLogs";
        richTextBoxLogs.ReadOnly = true;
        richTextBoxLogs.Size = new Size(834, 378);
        richTextBoxLogs.TabIndex = 0;
        richTextBoxLogs.Text = "";
        // 
        // groupBoxFilter
        // 
        groupBoxFilter.Controls.Add(comboBoxFilterTopic);
        groupBoxFilter.Controls.Add(labelFilterTopic);
        groupBoxFilter.Controls.Add(textBoxFilterRegex);
        groupBoxFilter.Controls.Add(labelFilterRegex);
        groupBoxFilter.Dock = DockStyle.Top;
        groupBoxFilter.Location = new Point(0, 0);
        groupBoxFilter.Name = "groupBoxFilter";
        groupBoxFilter.Size = new Size(840, 60);
        groupBoxFilter.TabIndex = 0;
        groupBoxFilter.TabStop = false;
        groupBoxFilter.Text = "过滤设置";
        // 
        // comboBoxFilterTopic
        // 
        comboBoxFilterTopic.DropDownStyle = ComboBoxStyle.DropDownList;
        comboBoxFilterTopic.FormattingEnabled = true;
        comboBoxFilterTopic.Location = new Point(70, 25);
        comboBoxFilterTopic.Name = "comboBoxFilterTopic";
        comboBoxFilterTopic.Size = new Size(200, 25);
        comboBoxFilterTopic.TabIndex = 0;
        // 
        // labelFilterTopic
        // 
        labelFilterTopic.AutoSize = true;
        labelFilterTopic.Location = new Point(10, 28);
        labelFilterTopic.Name = "labelFilterTopic";
        labelFilterTopic.Size = new Size(35, 17);
        labelFilterTopic.TabIndex = 1;
        labelFilterTopic.Text = "主题:";
        // 
        // textBoxFilterRegex
        // 
        textBoxFilterRegex.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        textBoxFilterRegex.AnimateReadOnly = false;
        textBoxFilterRegex.BorderStyle = BorderStyle.None;
        textBoxFilterRegex.Depth = 0;
        textBoxFilterRegex.Font = new Font("Roboto", 16F, FontStyle.Regular, GraphicsUnit.Pixel);
        textBoxFilterRegex.LeadingIcon = null;
        textBoxFilterRegex.Location = new Point(350, 20);
        textBoxFilterRegex.MaxLength = 32767;
        textBoxFilterRegex.MouseState = MaterialSkin.MouseState.OUT;
        textBoxFilterRegex.Multiline = false;
        textBoxFilterRegex.Name = "textBoxFilterRegex";
        textBoxFilterRegex.Size = new Size(480, 50);
        textBoxFilterRegex.TabIndex = 2;
        textBoxFilterRegex.Text = "";
        textBoxFilterRegex.TrailingIcon = null;
        textBoxFilterRegex.TextChanged += TextBoxFilterRegex_TextChanged;
        // 
        // labelFilterRegex
        // 
        labelFilterRegex.AutoSize = true;
        labelFilterRegex.Location = new Point(280, 28);
        labelFilterRegex.Name = "labelFilterRegex";
        labelFilterRegex.Size = new Size(35, 17);
        labelFilterRegex.TabIndex = 3;
        labelFilterRegex.Text = "正则:";
        // 
        // statusStrip1
        // 
        statusStrip1.Items.AddRange(new ToolStripItem[] { toolStripStatusLabelConnection, toolStripStatusLabelSubscriptions, toolStripStatusLabelIP });
        statusStrip1.Location = new Point(3, 675);
        statusStrip1.Name = "statusStrip1";
        statusStrip1.Size = new Size(1194, 22);
        statusStrip1.TabIndex = 0;
        statusStrip1.Text = "statusStrip1";
        // 
        // toolStripStatusLabelConnection
        // 
        toolStripStatusLabelConnection.Name = "toolStripStatusLabelConnection";
        toolStripStatusLabelConnection.Size = new Size(99, 17);
        toolStripStatusLabelConnection.Text = "连接状态: 未连接";
        // 
        // toolStripStatusLabelSubscriptions
        // 
        toolStripStatusLabelSubscriptions.Name = "toolStripStatusLabelSubscriptions";
        toolStripStatusLabelSubscriptions.Size = new Size(985, 17);
        toolStripStatusLabelSubscriptions.Spring = true;
        toolStripStatusLabelSubscriptions.Text = "订阅数量: 0";
        // 
        // toolStripStatusLabelIP
        // 
        toolStripStatusLabelIP.Name = "toolStripStatusLabelIP";
        toolStripStatusLabelIP.Size = new Size(95, 17);
        toolStripStatusLabelIP.Text = "本机IP: 获取中...";
        // 
        // panelTitleBar
        // 
        panelTitleBar.Controls.Add(buttonMinimize);
        panelTitleBar.Controls.Add(buttonMaximize);
        panelTitleBar.Controls.Add(buttonClose);
        panelTitleBar.Controls.Add(labelTitle);
        panelTitleBar.Dock = DockStyle.Top;
        panelTitleBar.Location = new Point(3, 0);
        panelTitleBar.Name = "panelTitleBar";
        panelTitleBar.Size = new Size(1194, 40);
        panelTitleBar.TabIndex = 0;
        panelTitleBar.MouseDown += PanelTitleBar_MouseDown;
        // 
        // buttonMinimize
        // 
        buttonMinimize.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        buttonMinimize.AutoSizeMode = AutoSizeMode.GrowAndShrink;
        buttonMinimize.Density = MaterialButton.MaterialButtonDensity.Default;
        buttonMinimize.Depth = 0;
        buttonMinimize.HighEmphasis = true;
        buttonMinimize.Icon = null;
        buttonMinimize.Location = new Point(974, 5);
        buttonMinimize.Margin = new Padding(4, 6, 4, 6);
        buttonMinimize.MouseState = MaterialSkin.MouseState.HOVER;
        buttonMinimize.Name = "buttonMinimize";
        buttonMinimize.NoAccentTextColor = Color.Empty;
        buttonMinimize.Size = new Size(64, 36);
        buttonMinimize.TabIndex = 3;
        buttonMinimize.Text = "─";
        buttonMinimize.Type = MaterialButton.MaterialButtonType.Contained;
        buttonMinimize.UseAccentColor = false;
        buttonMinimize.UseVisualStyleBackColor = true;
        buttonMinimize.Click += ButtonMinimize_Click;
        // 
        // buttonMaximize
        // 
        buttonMaximize.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        buttonMaximize.AutoSizeMode = AutoSizeMode.GrowAndShrink;
        buttonMaximize.Density = MaterialButton.MaterialButtonDensity.Default;
        buttonMaximize.Depth = 0;
        buttonMaximize.HighEmphasis = true;
        buttonMaximize.Icon = null;
        buttonMaximize.Location = new Point(1049, 5);
        buttonMaximize.Margin = new Padding(4, 6, 4, 6);
        buttonMaximize.MouseState = MaterialSkin.MouseState.HOVER;
        buttonMaximize.Name = "buttonMaximize";
        buttonMaximize.NoAccentTextColor = Color.Empty;
        buttonMaximize.Size = new Size(64, 36);
        buttonMaximize.TabIndex = 2;
        buttonMaximize.Text = "□";
        buttonMaximize.Type = MaterialButton.MaterialButtonType.Contained;
        buttonMaximize.UseAccentColor = false;
        buttonMaximize.UseVisualStyleBackColor = true;
        buttonMaximize.Click += ButtonMaximize_Click;
        // 
        // buttonClose
        // 
        buttonClose.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        buttonClose.AutoSizeMode = AutoSizeMode.GrowAndShrink;
        buttonClose.Density = MaterialButton.MaterialButtonDensity.Default;
        buttonClose.Depth = 0;
        buttonClose.HighEmphasis = true;
        buttonClose.Icon = null;
        buttonClose.Location = new Point(1124, 5);
        buttonClose.Margin = new Padding(4, 6, 4, 6);
        buttonClose.MouseState = MaterialSkin.MouseState.HOVER;
        buttonClose.Name = "buttonClose";
        buttonClose.NoAccentTextColor = Color.Empty;
        buttonClose.Size = new Size(64, 36);
        buttonClose.TabIndex = 1;
        buttonClose.Text = "✕";
        buttonClose.Type = MaterialButton.MaterialButtonType.Contained;
        buttonClose.UseAccentColor = false;
        buttonClose.UseVisualStyleBackColor = true;
        buttonClose.Click += ButtonClose_Click;
        // 
        // labelTitle
        // 
        labelTitle.AutoSize = true;
        labelTitle.Font = new Font("Microsoft YaHei UI", 14F, FontStyle.Bold);
        labelTitle.Location = new Point(10, 8);
        labelTitle.Name = "labelTitle";
        labelTitle.Size = new Size(148, 26);
        labelTitle.TabIndex = 0;
        labelTitle.Text = "MQTT测试工具";
        labelTitle.MouseDown += PanelTitleBar_MouseDown;
        // 
        // MainFrom
        // 
        AutoScaleDimensions = new SizeF(7F, 17F);
        AutoScaleMode = AutoScaleMode.Font;
        ClientSize = new Size(1200, 700);
        Controls.Add(splitContainer1);
        Controls.Add(menuStrip1);
        Controls.Add(panelTitleBar);
        Controls.Add(statusStrip1);
        FormStyle = FormStyles.StatusAndActionBar_None;
        MainMenuStrip = menuStrip1;
        MinimumSize = new Size(900, 600);
        Name = "MainFrom";
        Padding = new Padding(3, 0, 3, 3);
        StartPosition = FormStartPosition.CenterScreen;
        Text = "MQTT测试工具";
        FormClosing += MainFrom_FormClosing;
        menuStrip1.ResumeLayout(false);
        menuStrip1.PerformLayout();
        splitContainer1.Panel1.ResumeLayout(false);
        splitContainer1.Panel2.ResumeLayout(false);
        ((System.ComponentModel.ISupportInitialize)splitContainer1).EndInit();
        splitContainer1.ResumeLayout(false);
        panelLeft.ResumeLayout(false);
        groupBoxSubscriptions.ResumeLayout(false);
        groupBoxSubscriptions.PerformLayout();
        groupBoxConnection.ResumeLayout(false);
        groupBoxConnection.PerformLayout();
        panelRight.ResumeLayout(false);
        groupBoxPublish.ResumeLayout(false);
        groupBoxPublish.PerformLayout();
        groupBoxLogs.ResumeLayout(false);
        groupBoxFilter.ResumeLayout(false);
        groupBoxFilter.PerformLayout();
        statusStrip1.ResumeLayout(false);
        statusStrip1.PerformLayout();
        panelTitleBar.ResumeLayout(false);
        panelTitleBar.PerformLayout();
        ResumeLayout(false);
        PerformLayout();

    }

    #endregion

    private MenuStrip menuStrip1;
    private ToolStripMenuItem 连接ToolStripMenuItem;
    private ToolStripMenuItem 连接ToolStripMenuItem1;
    private ToolStripMenuItem 断开连接ToolStripMenuItem;
    private ToolStripMenuItem 设置ToolStripMenuItem;
    private ToolStripMenuItem 关于ToolStripMenuItem;
    private SplitContainer splitContainer1;
    private Panel panelLeft;
    private GroupBox groupBoxConnection;
    private MaterialSkin.Controls.MaterialButton buttonConnect;
    private TextBox textBoxPassword;
    private Label labelPassword;
    private TextBox textBoxUsername;
    private Label labelUsername;
    private TextBox textBoxPort;
    private Label labelPort;
    private TextBox textBoxServer;
    private Label labelServer;
    private GroupBox groupBoxSubscriptions;
    private MaterialSkin.Controls.MaterialButton buttonAddSubscription;
    private FlowLayoutPanel flowLayoutPanelSubscriptions;
    private Panel panelRight;
    private GroupBox groupBoxFilter;
    private ComboBox comboBoxFilterTopic;
    private Label labelFilterTopic;
    private MaterialSkin.Controls.MaterialTextBox textBoxFilterRegex;
    private Label labelFilterRegex;
    private GroupBox groupBoxLogs;
    private RichTextBox richTextBoxLogs;
    private GroupBox groupBoxPublish;
    private ComboBox comboBoxPublishTopic;
    private Label labelPublishTopic;
    private ComboBox comboBoxPublishType;
    private Label labelPublishType;
    private MaterialSkin.Controls.MaterialMultiLineTextBox textBoxPublishMessage;
    private Label labelPublishMessage;
    private MaterialSkin.Controls.MaterialButton buttonPublish;
    private StatusStrip statusStrip1;
    private ToolStripStatusLabel toolStripStatusLabelConnection;
    private ToolStripStatusLabel toolStripStatusLabelSubscriptions;
    private ToolStripStatusLabel toolStripStatusLabelIP;
    private Panel panelTitleBar;
    private MaterialSkin.Controls.MaterialButton buttonMinimize;
    private MaterialSkin.Controls.MaterialButton buttonMaximize;
    private MaterialSkin.Controls.MaterialButton buttonClose;
    private Label labelTitle;
    private Panel panelServerUnderline;
    private Panel panelPasswordUnderline;
    private Panel panelUsernameUnderline;
    private Panel panelPortUnderline;
}
