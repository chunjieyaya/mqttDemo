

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
        System.ComponentModel.ComponentResourceManager resources = new System.ComponentModel.ComponentResourceManager(typeof(MainFrom));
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
        buttonAddSubscription = new Button();
        groupBoxConnection = new GroupBox();
        panelPortUnderline = new Panel();
        panelUsernameUnderline = new Panel();
        panelPasswordUnderline = new Panel();
        panelServerUnderline = new Panel();
        buttonConnect = new Button();
        textBoxPassword = new TextBox();
        labelPassword = new Label();
        textBoxUsername = new TextBox();
        labelUsername = new Label();
        textBoxPort = new TextBox();
        labelPort = new Label();
        textBoxServer = new TextBox();
        labelServer = new Label();
        panelRight = new Panel();
        splitContainerRight = new SplitContainer();
        groupBoxLogs = new GroupBox();
        richTextBoxLogs = new RichTextBox();
        groupBoxPublish = new GroupBox();
        comboBoxPublishTopic = new ComboBox();
        comboBoxPublishType = new ComboBox();
        labelPublishType = new Label();
        textBoxPublishMessage = new TextBox();
        labelPublishMessage = new Label();
        buttonPublish = new Button();
        labelPublishTopic = new Label();
        groupBoxFilter = new GroupBox();
        buttonClearLogs = new Button();
        comboBoxFilterTopic = new ComboBox();
        labelFilterTopic = new Label();
        textBoxFilterRegex = new TextBox();
        labelFilterRegex = new Label();
        statusStrip1 = new StatusStrip();
        toolStripStatusLabelConnection = new ToolStripStatusLabel();
        toolStripStatusLabelSubscriptions = new ToolStripStatusLabel();
        toolStripStatusLabelIP = new ToolStripStatusLabel();
        menuStrip1.SuspendLayout();
        ((System.ComponentModel.ISupportInitialize)splitContainer1).BeginInit();
        splitContainer1.Panel1.SuspendLayout();
        splitContainer1.Panel2.SuspendLayout();
        splitContainer1.SuspendLayout();
        panelLeft.SuspendLayout();
        groupBoxSubscriptions.SuspendLayout();
        groupBoxConnection.SuspendLayout();
        panelRight.SuspendLayout();
        ((System.ComponentModel.ISupportInitialize)splitContainerRight).BeginInit();
        splitContainerRight.Panel1.SuspendLayout();
        splitContainerRight.Panel2.SuspendLayout();
        splitContainerRight.SuspendLayout();
        groupBoxLogs.SuspendLayout();
        groupBoxPublish.SuspendLayout();
        groupBoxFilter.SuspendLayout();
        statusStrip1.SuspendLayout();
        SuspendLayout();
        // 
        // menuStrip1
        // 
        menuStrip1.ImageScalingSize = new Size(24, 24);
        menuStrip1.Items.AddRange(new ToolStripItem[] { 连接ToolStripMenuItem, 设置ToolStripMenuItem, 关于ToolStripMenuItem });
        menuStrip1.Location = new Point(2, 2);
        menuStrip1.Name = "menuStrip1";
        menuStrip1.Size = new Size(1071, 25);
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
        splitContainer1.Location = new Point(2, 27);
        splitContainer1.Name = "splitContainer1";
        // 
        // splitContainer1.Panel1
        // 
        splitContainer1.Panel1.Controls.Add(panelLeft);
        // 
        // splitContainer1.Panel2
        // 
        splitContainer1.Panel2.Controls.Add(panelRight);
        splitContainer1.Size = new Size(1071, 630);
        splitContainer1.SplitterDistance = 313;
        splitContainer1.TabIndex = 2;
        // 
        // panelLeft
        // 
        panelLeft.Controls.Add(groupBoxSubscriptions);
        panelLeft.Controls.Add(groupBoxConnection);
        panelLeft.Dock = DockStyle.Fill;
        panelLeft.Location = new Point(0, 0);
        panelLeft.Name = "panelLeft";
        panelLeft.Size = new Size(313, 630);
        panelLeft.TabIndex = 0;
        // 
        // groupBoxSubscriptions
        // 
        groupBoxSubscriptions.Controls.Add(flowLayoutPanelSubscriptions);
        groupBoxSubscriptions.Controls.Add(buttonAddSubscription);
        groupBoxSubscriptions.Dock = DockStyle.Fill;
        groupBoxSubscriptions.Location = new Point(0, 236);
        groupBoxSubscriptions.Name = "groupBoxSubscriptions";
        groupBoxSubscriptions.Size = new Size(313, 394);
        groupBoxSubscriptions.TabIndex = 1;
        groupBoxSubscriptions.TabStop = false;
        groupBoxSubscriptions.Text = "订阅主题";
        // 
        // flowLayoutPanelSubscriptions
        // 
        flowLayoutPanelSubscriptions.AutoScroll = true;
        flowLayoutPanelSubscriptions.Dock = DockStyle.Fill;
        flowLayoutPanelSubscriptions.FlowDirection = FlowDirection.TopDown;
        flowLayoutPanelSubscriptions.Location = new Point(3, 45);
        flowLayoutPanelSubscriptions.Name = "flowLayoutPanelSubscriptions";
        flowLayoutPanelSubscriptions.Size = new Size(307, 346);
        flowLayoutPanelSubscriptions.TabIndex = 1;
        flowLayoutPanelSubscriptions.WrapContents = false;
        // 
        // buttonAddSubscription
        // 
        buttonAddSubscription.Dock = DockStyle.Top;
        buttonAddSubscription.Location = new Point(3, 19);
        buttonAddSubscription.Name = "buttonAddSubscription";
        buttonAddSubscription.Size = new Size(307, 26);
        buttonAddSubscription.TabIndex = 0;
        buttonAddSubscription.Text = "+ 添加订阅";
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
        groupBoxConnection.Size = new Size(313, 236);
        groupBoxConnection.TabIndex = 0;
        groupBoxConnection.TabStop = false;
        groupBoxConnection.Text = "连接信息";
        // 
        // panelPortUnderline
        // 
        panelPortUnderline.BackColor = Color.Gray;
        panelPortUnderline.Location = new Point(59, 89);
        panelPortUnderline.Name = "panelPortUnderline";
        panelPortUnderline.Size = new Size(237, 2);
        panelPortUnderline.TabIndex = 13;
        // 
        // panelUsernameUnderline
        // 
        panelUsernameUnderline.BackColor = Color.Gray;
        panelUsernameUnderline.Location = new Point(59, 122);
        panelUsernameUnderline.Name = "panelUsernameUnderline";
        panelUsernameUnderline.Size = new Size(237, 2);
        panelUsernameUnderline.TabIndex = 12;
        // 
        // panelPasswordUnderline
        // 
        panelPasswordUnderline.BackColor = Color.Gray;
        panelPasswordUnderline.Location = new Point(59, 156);
        panelPasswordUnderline.Name = "panelPasswordUnderline";
        panelPasswordUnderline.Size = new Size(237, 2);
        panelPasswordUnderline.TabIndex = 11;
        // 
        // panelServerUnderline
        // 
        panelServerUnderline.BackColor = Color.Gray;
        panelServerUnderline.Location = new Point(59, 52);
        panelServerUnderline.Name = "panelServerUnderline";
        panelServerUnderline.Size = new Size(237, 2);
        panelServerUnderline.TabIndex = 10;
        // 
        // buttonConnect
        // 
        buttonConnect.Location = new Point(6, 184);
        buttonConnect.Name = "buttonConnect";
        buttonConnect.Size = new Size(41, 26);
        buttonConnect.TabIndex = 9;
        buttonConnect.Text = "连接";
        buttonConnect.UseVisualStyleBackColor = true;
        buttonConnect.Click += ButtonConnect_Click;
        // 
        // textBoxPassword
        // 
        textBoxPassword.BorderStyle = BorderStyle.None;
        textBoxPassword.Font = new Font("Microsoft Sans Serif", 12F);
        textBoxPassword.Location = new Point(59, 131);
        textBoxPassword.Name = "textBoxPassword";
        textBoxPassword.PasswordChar = '*';
        textBoxPassword.Size = new Size(237, 19);
        textBoxPassword.TabIndex = 7;
        // 
        // labelPassword
        // 
        labelPassword.AutoSize = true;
        labelPassword.Location = new Point(11, 134);
        labelPassword.Name = "labelPassword";
        labelPassword.Size = new Size(35, 17);
        labelPassword.TabIndex = 6;
        labelPassword.Text = "密码:";
        // 
        // textBoxUsername
        // 
        textBoxUsername.BorderStyle = BorderStyle.None;
        textBoxUsername.Font = new Font("Microsoft Sans Serif", 12F);
        textBoxUsername.Location = new Point(59, 97);
        textBoxUsername.Name = "textBoxUsername";
        textBoxUsername.Size = new Size(237, 19);
        textBoxUsername.TabIndex = 5;
        // 
        // labelUsername
        // 
        labelUsername.AutoSize = true;
        labelUsername.Location = new Point(11, 97);
        labelUsername.Name = "labelUsername";
        labelUsername.Size = new Size(35, 17);
        labelUsername.TabIndex = 4;
        labelUsername.Text = "用户:";
        // 
        // textBoxPort
        // 
        textBoxPort.BorderStyle = BorderStyle.None;
        textBoxPort.Font = new Font("Microsoft Sans Serif", 12F);
        textBoxPort.Location = new Point(59, 64);
        textBoxPort.Name = "textBoxPort";
        textBoxPort.Size = new Size(237, 19);
        textBoxPort.TabIndex = 3;
        textBoxPort.Text = "1883";
        // 
        // labelPort
        // 
        labelPort.AutoSize = true;
        labelPort.Location = new Point(11, 66);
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
        textBoxServer.Location = new Point(59, 27);
        textBoxServer.Name = "textBoxServer";
        textBoxServer.Size = new Size(238, 26);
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
        panelRight.Controls.Add(splitContainerRight);
        panelRight.Controls.Add(groupBoxFilter);
        panelRight.Dock = DockStyle.Fill;
        panelRight.Location = new Point(0, 0);
        panelRight.Name = "panelRight";
        panelRight.Size = new Size(754, 630);
        panelRight.TabIndex = 0;
        // 
        // splitContainerRight
        // 
        splitContainerRight.Dock = DockStyle.Fill;
        splitContainerRight.Location = new Point(0, 60);
        splitContainerRight.Name = "splitContainerRight";
        splitContainerRight.Orientation = Orientation.Horizontal;
        // 
        // splitContainerRight.Panel1
        // 
        splitContainerRight.Panel1.Controls.Add(groupBoxLogs);
        splitContainerRight.Panel1MinSize = 150;
        // 
        // splitContainerRight.Panel2
        // 
        splitContainerRight.Panel2.Controls.Add(groupBoxPublish);
        splitContainerRight.Panel2MinSize = 120;
        splitContainerRight.Size = new Size(754, 570);
        splitContainerRight.SplitterDistance = 414;
        splitContainerRight.SplitterWidth = 6;
        splitContainerRight.TabIndex = 1;
        // 
        // groupBoxLogs
        // 
        groupBoxLogs.Controls.Add(richTextBoxLogs);
        groupBoxLogs.Dock = DockStyle.Fill;
        groupBoxLogs.Location = new Point(0, 0);
        groupBoxLogs.Name = "groupBoxLogs";
        groupBoxLogs.Size = new Size(754, 414);
        groupBoxLogs.TabIndex = 1;
        groupBoxLogs.TabStop = false;
        groupBoxLogs.Text = "消息日志";
        // 
        // richTextBoxLogs
        // 
        richTextBoxLogs.Dock = DockStyle.Fill;
        richTextBoxLogs.Font = new Font("Microsoft YaHei UI", 12F);
        richTextBoxLogs.Location = new Point(3, 19);
        richTextBoxLogs.Name = "richTextBoxLogs";
        richTextBoxLogs.ReadOnly = true;
        richTextBoxLogs.Size = new Size(748, 392);
        richTextBoxLogs.TabIndex = 0;
        richTextBoxLogs.Text = "";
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
        groupBoxPublish.Dock = DockStyle.Fill;
        groupBoxPublish.Location = new Point(0, 0);
        groupBoxPublish.Name = "groupBoxPublish";
        groupBoxPublish.Size = new Size(754, 150);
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
        textBoxPublishMessage.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
        textBoxPublishMessage.Location = new Point(70, 60);
        textBoxPublishMessage.Multiline = true;
        textBoxPublishMessage.Name = "textBoxPublishMessage";
        textBoxPublishMessage.ScrollBars = ScrollBars.Vertical;
        textBoxPublishMessage.Size = new Size(572, 84);
        textBoxPublishMessage.TabIndex = 4;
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
        buttonPublish.Location = new Point(674, 60);
        buttonPublish.Name = "buttonPublish";
        buttonPublish.Size = new Size(41, 26);
        buttonPublish.TabIndex = 6;
        buttonPublish.Text = "发送";
        buttonPublish.UseVisualStyleBackColor = true;
        buttonPublish.Click += ButtonPublish_Click;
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
        // groupBoxFilter
        // 
        groupBoxFilter.Controls.Add(buttonClearLogs);
        groupBoxFilter.Controls.Add(comboBoxFilterTopic);
        groupBoxFilter.Controls.Add(labelFilterTopic);
        groupBoxFilter.Controls.Add(textBoxFilterRegex);
        groupBoxFilter.Controls.Add(labelFilterRegex);
        groupBoxFilter.Dock = DockStyle.Top;
        groupBoxFilter.Location = new Point(0, 0);
        groupBoxFilter.Name = "groupBoxFilter";
        groupBoxFilter.Size = new Size(754, 60);
        groupBoxFilter.TabIndex = 0;
        groupBoxFilter.TabStop = false;
        groupBoxFilter.Text = "过滤设置";
        // 
        // buttonClearLogs
        // 
        buttonClearLogs.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        buttonClearLogs.Location = new Point(664, 24);
        buttonClearLogs.Name = "buttonClearLogs";
        buttonClearLogs.Size = new Size(75, 25);
        buttonClearLogs.TabIndex = 4;
        buttonClearLogs.Text = "清空日志";
        buttonClearLogs.UseVisualStyleBackColor = true;
        buttonClearLogs.Click += ButtonClearLogs_Click;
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
        textBoxFilterRegex.Location = new Point(350, 25);
        textBoxFilterRegex.Name = "textBoxFilterRegex";
        textBoxFilterRegex.Size = new Size(306, 23);
        textBoxFilterRegex.TabIndex = 2;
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
        statusStrip1.ImageScalingSize = new Size(24, 24);
        statusStrip1.Items.AddRange(new ToolStripItem[] { toolStripStatusLabelConnection, toolStripStatusLabelSubscriptions, toolStripStatusLabelIP });
        statusStrip1.Location = new Point(2, 657);
        statusStrip1.Name = "statusStrip1";
        statusStrip1.Size = new Size(1071, 22);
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
        toolStripStatusLabelSubscriptions.Size = new Size(862, 17);
        toolStripStatusLabelSubscriptions.Spring = true;
        toolStripStatusLabelSubscriptions.Text = "订阅数量: 0";
        // 
        // toolStripStatusLabelIP
        // 
        toolStripStatusLabelIP.Name = "toolStripStatusLabelIP";
        toolStripStatusLabelIP.Size = new Size(95, 17);
        toolStripStatusLabelIP.Text = "本机IP: 获取中...";
        // 
        // MainFrom
        // 
        AutoScaleDimensions = new SizeF(7F, 17F);
        AutoScaleMode = AutoScaleMode.Font;
        ClientSize = new Size(1075, 681);
        Controls.Add(splitContainer1);
        Controls.Add(menuStrip1);
        Controls.Add(statusStrip1);
        Icon = (Icon)resources.GetObject("$this.Icon");
        MainMenuStrip = menuStrip1;
        MinimumSize = new Size(906, 611);
        Name = "MainFrom";
        Padding = new Padding(2);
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
        groupBoxConnection.ResumeLayout(false);
        groupBoxConnection.PerformLayout();
        panelRight.ResumeLayout(false);
        splitContainerRight.Panel1.ResumeLayout(false);
        splitContainerRight.Panel2.ResumeLayout(false);
        ((System.ComponentModel.ISupportInitialize)splitContainerRight).EndInit();
        splitContainerRight.ResumeLayout(false);
        groupBoxLogs.ResumeLayout(false);
        groupBoxPublish.ResumeLayout(false);
        groupBoxPublish.PerformLayout();
        groupBoxFilter.ResumeLayout(false);
        groupBoxFilter.PerformLayout();
        statusStrip1.ResumeLayout(false);
        statusStrip1.PerformLayout();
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
    private Button buttonConnect;
    private TextBox textBoxPassword;
    private Label labelPassword;
    private TextBox textBoxUsername;
    private Label labelUsername;
    private TextBox textBoxPort;
    private Label labelPort;
    private TextBox textBoxServer;
    private Label labelServer;
    private GroupBox groupBoxSubscriptions;
    private Button buttonAddSubscription;
    private FlowLayoutPanel flowLayoutPanelSubscriptions;
    private Panel panelRight;
    private SplitContainer splitContainerRight;
    private GroupBox groupBoxFilter;
    private Button buttonClearLogs;
    private ComboBox comboBoxFilterTopic;
    private Label labelFilterTopic;
    private TextBox textBoxFilterRegex;
    private Label labelFilterRegex;
    private GroupBox groupBoxLogs;
    private RichTextBox richTextBoxLogs;
    private GroupBox groupBoxPublish;
    private ComboBox comboBoxPublishTopic;
    private Label labelPublishTopic;
    private ComboBox comboBoxPublishType;
    private Label labelPublishType;
    private TextBox textBoxPublishMessage;
    private Label labelPublishMessage;
    private Button buttonPublish;
    private StatusStrip statusStrip1;
    private ToolStripStatusLabel toolStripStatusLabelConnection;
    private ToolStripStatusLabel toolStripStatusLabelSubscriptions;
    private ToolStripStatusLabel toolStripStatusLabelIP;
    private Panel panelServerUnderline;
    private Panel panelPasswordUnderline;
    private Panel panelUsernameUnderline;
    private Panel panelPortUnderline;
}
