const NETWORK_AUTO_REFRESH_SECONDS = 7;
const LAN_PORT_SCAN_PROTOCOLS = ["TCP", "UDP"];
const GIT_COMMAND_GROUPS = [
  {
    title: "一、项目初始与克隆",
    commands: [
      { command: "git init", useCase: "在当前文件夹里创建一个空的 Git 仓库", explanation: "你有一个新项目文件夹，想用 Git 管理它。" },
      { command: "git clone <url>", useCase: "把远程仓库完整复制到本地", explanation: "第一次参与团队项目，或下载别人的开源代码。" },
    ],
  },
  {
    title: "二、日常修改与提交",
    commands: [
      { command: "git status", useCase: "查看当前工作区有哪些文件被改了", explanation: "随时想知道自己改了什么、漏了什么。" },
      { command: "git add <file>", useCase: "把某个文件加入暂存区", explanation: "只想提交某一个文件，而不是全部修改。" },
      { command: "git add .", useCase: "把所有改动加入暂存区", explanation: "确认这一批改动都要提交。" },
      { command: 'git commit -m "说明"', useCase: "把暂存区改动打成一个版本", explanation: "完成一个小功能或修了一个 Bug，想保存一个快照。" },
      { command: 'git commit -am "说明"', useCase: "跳过 add，直接提交已跟踪文件的改动", explanation: "适合只改了几个已有文件的快速提交。" },
      { command: "git rm <file>", useCase: "删除文件并从 Git 跟踪中移除", explanation: "不再需要某个文件，想彻底删掉。" },
      { command: "git mv <old> <new>", useCase: "重命名或移动文件", explanation: "整理项目结构，把文件移到新的文件夹。" },
    ],
  },
  {
    title: "三、查看历史与对比",
    commands: [
      { command: "git log", useCase: "按时间倒序显示所有提交记录", explanation: "想看项目历史版本、每次改动详情。" },
      { command: "git log --oneline", useCase: "精简显示提交历史，每次提交一行", explanation: "快速浏览历史，不关心详细信息。" },
      { command: "git diff", useCase: "查看工作区里哪些文件做了改动", explanation: "提交前检查自己改了哪些代码，防止误提交。" },
      { command: "git diff --staged", useCase: "查看暂存区和上一次提交有什么区别", explanation: "准备提交前，确认加入暂存区的改动对不对。" },
      { command: "git show <commit-id>", useCase: "查看某次提交的具体改动内容", explanation: "想回看某次提交改了哪些代码。" },
    ],
  },
  {
    title: "四、撤销与回退",
    commands: [
      { command: "git checkout -- <file>", useCase: "放弃某个文件在工作区的所有修改", explanation: "改乱了某个文件，想回到修改之前的状态。" },
      { command: "git restore <file>", useCase: "新版 Git 替代 checkout 的命令，效果一样", explanation: "同上，推荐用这个。" },
      { command: "git reset HEAD <file>", useCase: "把某个文件从暂存区移出来，但工作区不改动", explanation: "不小心 add 了不想提交的文件。" },
      { command: "git reset --soft <commit>", useCase: "回退到某次提交，工作区和暂存区内容不变", explanation: "想重新整理几次提交，合并成一个。" },
      { command: "git reset --mixed <commit>", useCase: "回退到某次提交，保留工作区改动但清空暂存区", explanation: "想撤掉之前的提交，但保留代码改动重新提交。" },
      { command: "git reset --hard <commit>", useCase: "回退到某次提交，工作区也变成指定状态", explanation: "想彻底回到某次提交之后的状态，危险操作。" },
      { command: "git revert <commit>", useCase: "生成一个新提交，抵消某次提交的改动", explanation: "想撤销线上改动，又不想改历史，安全。" },
      { command: "git stash", useCase: "临时保存当前未提交改动", explanation: "正在改一半代码，突然要切分支修 Bug。" },
      { command: "git stash pop", useCase: "把刚才暂存起来的改动恢复回来", explanation: "修完 Bug 后，继续之前的开发。" },
    ],
  },
  {
    title: "五、分支管理",
    commands: [
      { command: "git branch", useCase: "列出本地所有分支，当前分支前面有星号", explanation: "看看现在有几个分支，自己在哪个分支上。" },
      { command: "git branch <name>", useCase: "基于当前分支创建一个新分支", explanation: "要开发一个新功能，不想影响主分支。" },
      { command: "git branch -d <name>", useCase: "删除本地某个已合并分支", explanation: "功能开发完了，清理废弃分支。" },
      { command: "git branch -D <name>", useCase: "强制删除本地分支", explanation: "确定不要某个分支了，强行清理。" },
      { command: "git switch <name>", useCase: "切换到另一个已存在的分支", explanation: "从主分支切到功能分支开发。" },
      { command: "git switch -c <name>", useCase: "创建并切换到新分支", explanation: "一步到位，创建分支并立刻打开它。" },
      { command: "git checkout <name>", useCase: "老版本切换分支命令", explanation: "习惯了 checkout 的老手继续用。" },
      { command: "git checkout -b <name>", useCase: "老版本创建并切换分支", explanation: "同上。" },
      { command: "git merge <name>", useCase: "把另一个分支的改动合并到当前分支", explanation: "功能开发完，把功能分支合入主分支。" },
      { command: "git rebase <name>", useCase: "把当前分支变基到另一个分支最新提交后面", explanation: "让历史更线性整洁，避免出现分叉，谨慎使用。" },
    ],
  },
  {
    title: "六、远程协作",
    commands: [
      { command: "git remote -v", useCase: "查看当前仓库关联了哪些远程地址", explanation: "忘了远程叫什么、地址对不对。" },
      { command: "git remote add <别名> <url>", useCase: "给远程仓库起个名字并关联上", explanation: "第一次把自己的仓库和 GitHub 连起来。" },
      { command: "git fetch <remote>", useCase: "从远程下载所有新提交和分支，但不自动合并", explanation: "想先看看远程有什么新东西，再决定怎么处理。" },
      { command: "git pull", useCase: "fetch + merge，把远程提交合并到当前分支", explanation: "每天上班第一件事，把团队最新代码拉到本地。" },
      { command: "git pull --rebase", useCase: "拉取远程代码并用 rebase 方式合并", explanation: "不喜欢 merge 产生分叉，喜欢直线历史。" },
      { command: "git push", useCase: "把本地当前分支的新提交推送到远程对应分支", explanation: "写完代码、提交后，上传到远程仓库。" },
      { command: "git push -u origin <分支>", useCase: "第一次推送某个分支时，设置远程跟踪关系", explanation: "首次把本地分支推送到远程，比如新的 main。" },
      { command: "git push origin --delete <分支>", useCase: "删除远程仓库上的某个分支", explanation: "功能上线后，清理远程的 feature 分支。" },
    ],
  },
  {
    title: "七、标签与发布",
    commands: [
      { command: "git tag", useCase: "列出所有标签", explanation: "想看项目发布了哪些版本。" },
      { command: "git tag <名字>", useCase: "在当前提交上打一个标签", explanation: "项目达到里程碑，标记一个版本。" },
      { command: "git push origin --tags", useCase: "把本地所有标签推送到远程", explanation: "让团队成员也能看到版本标签。" },
    ],
  },
  {
    title: "八、其他实用命令",
    commands: [
      { command: "git shortlog", useCase: "按作者分组显示提交记录", explanation: "统计每个人贡献了多少次提交。" },
      { command: "git blame <file>", useCase: "逐行显示某个文件每一行是谁最后一次修改的", explanation: "发现一行有 Bug，想知道是谁写的、什么时候写的。" },
      { command: "git reflog", useCase: "显示所有 HEAD 移动记录", explanation: "不小心 reset --hard 丢了东西，用它找回历史。" },
      { command: "git gc", useCase: "清理 Git 仓库中无用对象，压缩存储", explanation: "仓库越来越大，想瘦身一下。" },
    ],
  },
];
const GIT_COMMANDS = GIT_COMMAND_GROUPS.flatMap((group) => group.commands);
const GIT_SCENARIOS = [
  {
    title: "git 现有代码推送到远程",
    useCase: "本地开发完成后同步到远端分支",
    explanation: "适合把当前修改提交给团队或备份到远程仓库。",
    steps: [
      { command: "git init", description: "如果当前项目还没有 Git 仓库，先初始化一个仓库，这样后面的 add、commit、push 才有基础。" },
      { command: "git remote add origin <repo-url>", description: "把远程仓库地址关联到本地仓库，后面 push 才知道推到哪里。" },
      { command: "git branch -M main", description: "把当前分支统一命名为 main，避免默认分支名是 master 时和远程不一致。" },
      { command: "git status", description: "检查当前工作区状态，确认哪些文件被修改、哪些文件还没有加入暂存区。" },
      { command: "git add .", description: "把当前目录下所有改动加入暂存区，表示这些内容准备进入下一次提交。" },
      { command: 'git commit -m "feat: 提交说明"', description: "把暂存区内容生成一个本地提交，提交说明要写清楚本次改了什么。" },
      { command: "git push -u origin main", description: "第一次推送时顺便建立上游跟踪关系，之后直接 git push 就能同步 main。" },
    ],
  },
  {
    title: "git 删除上次提交",
    useCase: "刚提交完，发现提交内容或信息不对",
    explanation: "如果只是想撤销最近一次本地提交并保留代码，可以用 soft reset；如果已经推到远程，通常更适合用 revert。",
    steps: [
      { command: "git reset --soft HEAD~1", description: "撤销最近一次提交，但保留代码改动并继续放在暂存区里，方便马上重新提交；这更适合尚未推送到远程的情况。" },
      { command: "git status", description: "确认撤销后的文件状态，检查这些改动是否仍在暂存区。" },
      { command: 'git commit -m "修正后的提交说明"', description: "用新的提交说明重新生成提交，适合修正刚才写错的 commit message。" },
    ],
  },
  {
    title: "git 创建分支",
    useCase: "开始一个新功能或者修复任务",
    explanation: "先从当前分支切出一个干净的新分支，互不干扰。",
    steps: [
      { command: "git status", description: "先确认当前工作区干净，避免带着未提交改动切分支造成混乱。" },
      { command: "git switch -c feature/login", description: "基于当前分支创建 feature/login，并立即切换过去开始开发。" },
      { command: "git branch", description: "查看分支列表，确认星号已经落在新建分支上。" },
    ],
  },
  {
    title: "git 合并分支到主干",
    useCase: "功能开发完成，需要合回主分支",
    explanation: "常见于开发分支已经验证通过，准备合并到 main 或 master。",
    steps: [
      { command: "git switch main", description: "切回主干分支，后续合并动作会发生在 main 上。" },
      { command: "git pull origin main", description: "先同步远程主干最新代码，降低合并冲突概率。" },
      { command: "git merge feature/login", description: "把 feature/login 分支中的提交合并进当前 main 分支。" },
      { command: "git push origin main", description: "把合并后的 main 推送到远程，让远程主干也包含这次功能改动。" },
    ],
  },
  {
    title: "git 拉取远程最新代码",
    useCase: "团队有人已经提交了新内容",
    explanation: "先更新本地代码，避免后续提交建立在旧代码上。",
    steps: [
      { command: "git status", description: "拉取前先看本地有没有未提交改动，避免 pull 时出现不必要的冲突。" },
      { command: "git pull origin main", description: "从远程 origin 拉取 main 分支最新提交，并合并到当前分支。" },
      { command: "git status", description: "拉取后再确认工作区状态，看看是否合并成功、是否存在冲突。" },
    ],
  },
  {
    title: "git 只查看远程变化",
    useCase: "想先看看远程仓库更新了什么",
    explanation: "fetch 只拉信息不合并，适合先观察再决定。",
    steps: [
      { command: "git fetch origin", description: "只更新远程分支信息，不改动当前工作区和本地分支内容。" },
      { command: "git log --oneline --graph --decorate --all", description: "用简洁图形方式查看本地和远程分支的提交差异。" },
      { command: "git diff HEAD origin/main", description: "对比当前提交和远程 main 的代码差异，决定是否需要合并。" },
    ],
  },
  {
    title: "git 回退到某个提交",
    useCase: "需要把当前分支回到指定版本",
    explanation: "适合修复严重问题或快速回到一个稳定点。",
    steps: [
      { command: "git log --oneline", description: "先找到想回退到的提交编号，也就是 commit id。" },
      { command: "git reset --hard <commit-id>", description: "把当前分支、暂存区和工作区都回退到指定提交，后续改动会被丢弃。" },
      { command: "git status", description: "确认回退后的工作区是否干净，避免误以为还有旧改动残留。" },
    ],
  },
  {
    title: "git 暂存临时修改",
    useCase: "当前工作还没做完，但要先切换任务",
    explanation: "stash 会把未提交内容先收起来，等会儿还能拿回来。",
    steps: [
      { command: "git stash", description: "把当前未提交改动临时保存起来，让工作区恢复干净。" },
      { command: "git switch other-branch", description: "切换到其他分支处理紧急任务，不会被刚才的半成品改动挡住。" },
      { command: "git stash pop", description: "回到原任务后恢复刚才暂存的改动，并从 stash 列表里移除这份记录。" },
    ],
  },
  {
    title: "git 查看提交历史",
    useCase: "定位是谁改了什么、什么时候改的",
    explanation: "用更直观的图形方式看提交链路。",
    steps: [
      { command: "git log --oneline --graph --decorate", description: "用一行一个提交的方式查看历史，并显示分支/标签位置。" },
      { command: "git show <commit-id>", description: "查看某个具体提交的作者、时间、说明和代码改动内容。" },
      { command: "git diff <old-id> <new-id>", description: "对比两个提交之间的差异，适合追踪某段时间内到底改了什么。" },
    ],
  },
  {
    title: "git 克隆新项目并开始开发",
    useCase: "第一次接手一个仓库",
    explanation: "先把仓库拉到本地，再创建自己的开发分支。",
    steps: [
      { command: "git clone <repo-url>", description: "把远程仓库完整下载到本地，生成项目目录和 Git 历史；然后在仓库目录里继续操作。" },
      { command: "git switch -c feature/work", description: "创建自己的开发分支，避免直接在主干上改代码。" },
      { command: "git status", description: "确认当前分支和工作区状态，确保可以开始开发。" },
    ],
  },
];

const state = {
  isConnected: false,
  isServerRunning: false,
  isMqttServerAuthEnabled: false,
  serverClientCount: 0,
  serverClients: [],
  isServerClientPanelOpen: false,
  selectedServerClientId: "",
  localIp: "未找到",
  localIps: [],
  configPath: "",
  subscriptions: [],
  logs: [],
  pendingLogs: [],
  networkLogs: [],
  broadcastLogs: [],
  websocketLogs: [],
  isLogPaused: false,
  publishHistory: [],
  favorites: [],
  formattedLogKeys: new Set(),
  filterTopic: "全部",
  filterRegex: "",
  connectionMode: "client",
  publishTab: "compose",
  publishHistoryVisibleCount: 10,
  publishHistorySearch: "",
  publishFavoritesSearch: "",
  editingFavoriteNoteIndex: null,
  gitTab: "commands",
  gitSearchText: "",
  httpTab: "params",
  httpHistory: [],
  networkTab: "history",
  networkFavoritesSearch: "",
  editingNetworkLogNoteIndex: null,
  editingNetworkFavoriteNoteIndex: null,
  webSocketConnected: false,
  isWebSocketServerRunning: false,
  webSocketServerClients: [],
  websocketTab: "history",
  websocketFavoritesSearch: "",
  editingWebSocketLogNoteIndex: null,
  editingWebSocketFavoriteNoteIndex: null,
  activeTool: "mqtt",
  networkAutoRefreshTimer: null,
  networkRefreshCountdownValue: 0,
  networkConnectionSearchText: "",
  networkConnectionsData: [],
  isNetworkConnectionsLoading: false,
  networkConnectionSortKey: "",
  networkConnectionSortDirection: "asc",
  tcpClientConnected: false,
  isTcpServerRunning: false,
  tcpServerClients: [],
  udpClientReady: false,
  isUdpServerRunning: false,
  formattedJsonText: "",
  lanScan: {
    ipRange: "",
    devices: [],
    scannedAt: "",
    total: 0,
    completed: 0,
    percent: 0,
    isScanning: false,
    filter: "all",
    search: "",
    isPortScanning: false,
    scanPort: 0,
    portScanningIps: new Set(),       // 正在扫描端口的 IP 集合（支持多 IP 并发）
    portScanProgress: new Map(),      // ip → 进度对象 {scanned, total, openPorts}
    portStopFlags: new Map(),         // ip → boolean，用于按 IP 单独停止
    portSearch: "", // 端口搜索结果搜索关键词
    currentScanIp: null, // 当前正在扫描的IP（保留向后兼容）
    scannedPorts: [], // 已扫描的开放端口/协议列表
    checkedPorts: new Map(), // ip → [{port, protocol, isOpen}]，记录手动检测过的端口结果
    // 设备发现视图状态：排序、卡片/表格切换、详情抽屉与探测选项。
    sort: "ip-asc",
    view: "card",
    stage: "done",
    gatewayMac: "",
    probeOptions: { enableIcmp: true, enableTcp: true, resolveName: true },
    detailIp: null,
    pingingIp: null,
  },
  lanHistoryLoaded: false,
};

const elements = {
  toolNav: document.querySelector("#tool-nav"),
  appShell: document.querySelector(".app-shell"),
  layoutResizer: document.querySelector("#layout-resizer"),
  connectionBadge: document.querySelector("#connection-badge"),
  connectionModeTabs: document.querySelector("#connection-mode-tabs"),
  clientConnectionPanel: document.querySelector("#client-connection-panel"),
  serverConnectionPanel: document.querySelector("#server-connection-panel"),
  connectButton: document.querySelector("#connect-button"),
  serverToggleButton: document.querySelector("#server-toggle-button"),
  serverStatusText: document.querySelector("#server-status-text"),
  serverClientCountButton: document.querySelector("#server-client-count-button"),
  serverClientPanel: document.querySelector("#server-client-panel"),
  serverClientList: document.querySelector("#server-client-list"),
  serverClientDetail: document.querySelector("#server-client-detail"),
  configPath: document.querySelector("#config-path"),
  localIpInput: document.querySelector("#local-ip-input"),
  serverLocalIpInput: document.querySelector("#server-local-ip-input"),
  serverInput: document.querySelector("#server-input"),
  portInput: document.querySelector("#port-input"),
  serverListenPortInput: document.querySelector("#server-listen-port-input"),
  usernameInput: document.querySelector("#username-input"),
  passwordInput: document.querySelector("#password-input"),
  clientIdInput: document.querySelector("#client-id-input"),
  subscriptionInput: document.querySelector("#subscription-input"),
  addSubscriptionButton: document.querySelector("#add-subscription-button"),
  subscriptionList: document.querySelector("#subscription-list"),
  subscriptionCount: document.querySelector("#subscription-count"),
  filterTopicSelect: document.querySelector("#filter-topic-select"),
  filterRegexInput: document.querySelector("#filter-regex-input"),
  filterHint: document.querySelector("#filter-hint"),
  logList: document.querySelector("#log-list"),
  logCount: document.querySelector("#log-count"),
  mqttAutoScrollCheckbox: document.querySelector("#mqtt-auto-scroll-checkbox"),
  networkAutoScrollCheckbox: document.querySelector("#network-auto-scroll-checkbox"),
  websocketAutoScrollCheckbox: document.querySelector("#websocket-auto-scroll-checkbox"),
  clearLogsButton: document.querySelector("#clear-logs-button"),
  pauseLogsButton: document.querySelector("#pause-logs-button"),
  publishTopicInput: document.querySelector("#publish-topic-input"),
  publishTypeSelect: document.querySelector("#publish-type-select"),
  publishMessageInput: document.querySelector("#publish-message-input"),
  publishButton: document.querySelector("#publish-button"),
  publishFormatButton: document.querySelector("#publish-format-button"),
  publishTabs: document.querySelector("#publish-tabs"),
  publishComposePanel: document.querySelector("#publish-compose-panel"),
  publishHistoryPanel: document.querySelector("#publish-history-panel"),
  publishFavoritesPanel: document.querySelector("#publish-favorites-panel"),
  publishHistorySearchInput: document.querySelector("#publish-history-search-input"),
  publishFavoritesSearchInput: document.querySelector("#publish-favorites-search-input"),
  publishHistoryList: document.querySelector("#publish-history-list"),
  publishHistoryLoadMoreBar: document.querySelector("#publish-history-load-more-bar"),
  publishHistoryLoadMoreButton: document.querySelector("#publish-history-load-more-button"),
  publishFavoritesList: document.querySelector("#publish-favorites-list"),
  gitTabs: document.querySelector("#git-tabs"),
  gitSearchInput: document.querySelector("#git-search-input"),
  gitMatchCount: document.querySelector("#git-match-count"),
  gitCommandPanel: document.querySelector("#git-command-panel"),
  gitScenarioPanel: document.querySelector("#git-scenario-panel"),
  gitCommandGroups: document.querySelector("#git-command-groups"),
  gitScenarioList: document.querySelector("#git-scenario-list"),
  toast: document.querySelector("#toast"),
  subscriptionOptions: document.querySelector("#subscription-options"),
  lanIpRangeInput: document.querySelector("#lan-ip-range-input"),
  lanStartScanButton: document.querySelector("#lan-start-scan-button"),
  lanStopScanButton: document.querySelector("#lan-stop-scan-button"),
  lanScanSummary: document.querySelector("#lan-scan-summary"),
  lanSearchInput: document.querySelector("#lan-search-input"),
  lanFilterTabs: document.querySelector("#lan-filter-tabs"),
  lanSortSelect: document.querySelector("#lan-sort-select"),
  lanViewToggle: document.querySelector("#lan-view-toggle"),
  lanReloadButton: document.querySelector("#lan-reload-button"),
  lanResultCount: document.querySelector("#lan-result-count"),
  lanCardGrid: document.querySelector("#lan-card-grid"),
  lanTableView: document.querySelector("#lan-table-view"),
  lanEmptyState: document.querySelector("#lan-empty-state"),
  lanExportButton: document.querySelector("#lan-export-button"),
  lanCopyButton: document.querySelector("#lan-copy-button"),
  lanProbeIcmp: document.querySelector("#lan-probe-icmp"),
  lanProbeTcp: document.querySelector("#lan-probe-tcp"),
  lanProbeName: document.querySelector("#lan-probe-name"),
  lanDeviceDrawer: document.querySelector("#lan-device-drawer"),
  lanDrawerTitle: document.querySelector("#lan-drawer-title"),
  lanDrawerSubtitle: document.querySelector("#lan-drawer-subtitle"),
  lanDrawerBody: document.querySelector("#lan-drawer-body"),
  lanDrawerClose: document.querySelector("#lan-drawer-close"),
  lanDeviceTableBody: document.querySelector("#lan-device-table-body"),
  lanPortInput: document.querySelector("#lan-port-input"),
  lanPortScanButton: document.querySelector("#lan-port-scan-button"),
  // 端口扫描结果页面元素
  lanPortScanBackButton: document.querySelector("#lan-port-scan-back-button"),
  lanPortScanIp: document.querySelector("#lan-port-scan-ip"),
  lanPortScanOpenCount: document.querySelector("#lan-port-scan-open-count"),
  lanPortScanProgress: document.querySelector("#lan-port-scan-progress"),
  lanPortSearchInput: document.querySelector("#lan-port-search-input"),
  lanPortScanTableBody: document.querySelector("#lan-port-scan-table-body"),
  refreshNetworkConnectionsButton: document.querySelector("#refresh-network-connections"),
  networkAutoRefreshCheckbox: document.querySelector("#network-auto-refresh-checkbox"),
  networkRefreshCountdown: document.querySelector("#network-refresh-countdown"),
  networkConnectionSearch: document.querySelector("#network-connection-search"),
  networkConnectionsTableBody: document.querySelector("#network-connections-table-body"),
  tcpClientBadge: document.querySelector("#tcp-client-badge"),
  tcpServerBadge: document.querySelector("#tcp-server-badge"),
  udpClientBadge: document.querySelector("#udp-client-badge"),
  udpServerBadge: document.querySelector("#udp-server-badge"),
  tcpClientHostField: document.querySelector("#tcp-client-host-field"),
  tcpClientHostInput: document.querySelector("#tcp-client-host-input"),
  tcpClientTargetModeSelect: document.querySelector("#tcp-client-target-mode-select"),
  tcpClientIpRangeField: document.querySelector("#tcp-client-ip-range-field"),
  tcpClientIpRangeInput: document.querySelector("#tcp-client-ip-range-input"),
  tcpClientPortInput: document.querySelector("#tcp-client-port-input"),
  tcpClientToggleButton: document.querySelector("#tcp-client-toggle-button"),
  tcpClientPingButton: document.querySelector("#tcp-client-ping-button"),
  tcpServerPortInput: document.querySelector("#tcp-server-port-input"),
  tcpServerToggleButton: document.querySelector("#tcp-server-toggle-button"),
  tcpServerStatusText: document.querySelector("#tcp-server-status-text"),
  udpClientHostField: document.querySelector("#udp-client-host-field"),
  udpClientHostInput: document.querySelector("#udp-client-host-input"),
  udpClientTargetModeSelect: document.querySelector("#udp-client-target-mode-select"),
  udpClientIpRangeField: document.querySelector("#udp-client-ip-range-field"),
  udpClientIpRangeInput: document.querySelector("#udp-client-ip-range-input"),
  udpClientPortInput: document.querySelector("#udp-client-port-input"),
  udpClientLocalPortInput: document.querySelector("#udp-client-local-port-input"),
  udpClientToggleButton: document.querySelector("#udp-client-toggle-button"),
  udpClientPingButton: document.querySelector("#udp-client-ping-button"),
  udpServerPortInput: document.querySelector("#udp-server-port-input"),
  udpServerToggleButton: document.querySelector("#udp-server-toggle-button"),
  udpServerStatusText: document.querySelector("#udp-server-status-text"),
  networkSendChannelSelect: document.querySelector("#network-send-channel-select"),
  networkMessageTypeSelect: document.querySelector("#network-message-type-select"),
  networkTcpServerTargetRow: document.querySelector("#network-tcp-server-target-row"),
  networkTcpClientTargetSelect: document.querySelector("#network-tcp-client-target-select"),
  networkUdpServerTargetRow: document.querySelector("#network-udp-server-target-row"),
  networkUdpTargetHostInput: document.querySelector("#network-udp-target-host-input"),
  networkUdpTargetPortInput: document.querySelector("#network-udp-target-port-input"),
  networkMessageInput: document.querySelector("#network-message-input"),
  networkSendButton: document.querySelector("#network-send-button"),
  networkFormatButton: document.querySelector("#network-format-button"),
  broadcastPresetSelect: document.querySelector("#broadcast-preset-select"),
  broadcastHostInput: document.querySelector("#broadcast-host-input"),
  broadcastPortInput: document.querySelector("#broadcast-port-input"),
  broadcastMessageTypeSelect: document.querySelector("#broadcast-message-type-select"),
  broadcastMessageInput: document.querySelector("#broadcast-message-input"),
  broadcastSendButton: document.querySelector("#broadcast-send-button"),
  broadcastListenPortInput: document.querySelector("#broadcast-listen-port-input"),
  broadcastListenerToggleButton: document.querySelector("#broadcast-listener-toggle-button"),
  broadcastListenerBadge: document.querySelector("#broadcast-listener-badge"),
  broadcastClearLogsButton: document.querySelector("#broadcast-clear-logs-button"),
  broadcastLogCount: document.querySelector("#broadcast-log-count"),
  broadcastLogList: document.querySelector("#broadcast-log-list"),
  httpMethodSelect: document.querySelector("#http-method-select"),
  httpUrlInput: document.querySelector("#http-url-input"),
  httpSendButton: document.querySelector("#http-send-button"),
  httpRequestTabs: document.querySelector("#http-request-tabs"),
  httpParamsPanel: document.querySelector("#http-params-panel"),
  httpHeadersPanel: document.querySelector("#http-headers-panel"),
  httpBodyPanel: document.querySelector("#http-body-panel"),
  httpHistoryPanel: document.querySelector("#http-history-panel"),
  httpHistoryList: document.querySelector("#http-history-list"),
  httpAddParamButton: document.querySelector("#http-add-param-button"),
  httpAddHeaderButton: document.querySelector("#http-add-header-button"),
  httpParamsList: document.querySelector("#http-params-list"),
  httpHeadersList: document.querySelector("#http-headers-list"),
  httpBodyInput: document.querySelector("#http-body-input"),
  httpResponseStatus: document.querySelector("#http-response-status"),
  httpResponseMeta: document.querySelector("#http-response-meta"),
  httpResponseHeaders: document.querySelector("#http-response-headers"),
  httpResponseBody: document.querySelector("#http-response-body"),
  httpClearResponseButton: document.querySelector("#http-clear-response-button"),
  networkTabs: document.querySelector("#network-tabs"),
  networkHistoryPanel: document.querySelector("#network-history-panel"),
  networkFavoritesPanel: document.querySelector("#network-favorites-panel"),
  networkClearLogsButton: document.querySelector("#network-clear-logs-button"),
  networkLogCount: document.querySelector("#network-log-count"),
  networkLogList: document.querySelector("#network-log-list"),
  networkFavoritesSearchInput: document.querySelector("#network-favorites-search-input"),
  networkFavoritesList: document.querySelector("#network-favorites-list"),
  websocketBadge: document.querySelector("#websocket-badge"),
  websocketUrlInput: document.querySelector("#websocket-url-input"),
  websocketLocalIpInput: document.querySelector("#websocket-local-ip-input"),
  websocketConnectButton: document.querySelector("#websocket-connect-button"),
  websocketStatusText: document.querySelector("#websocket-status-text"),
  websocketServerBadge: document.querySelector("#websocket-server-badge"),
  websocketServerPortInput: document.querySelector("#websocket-server-port-input"),
  websocketServerToggleButton: document.querySelector("#websocket-server-toggle-button"),
  websocketServerStatusText: document.querySelector("#websocket-server-status-text"),
  websocketSendChannelSelect: document.querySelector("#websocket-send-channel-select"),
  websocketServerTargetField: document.querySelector("#websocket-server-target-field"),
  websocketServerTargetSelect: document.querySelector("#websocket-server-target-select"),
  websocketMessageTypeSelect: document.querySelector("#websocket-message-type-select"),
  websocketMessageInput: document.querySelector("#websocket-message-input"),
  websocketSendButton: document.querySelector("#websocket-send-button"),
  websocketAddFavoriteButton: document.querySelector("#websocket-add-favorite-button"),
  websocketClearLogsButton: document.querySelector("#websocket-clear-logs-button"),
  websocketLogCount: document.querySelector("#websocket-log-count"),
  websocketLogList: document.querySelector("#websocket-log-list"),
  websocketTabs: document.querySelector("#websocket-tabs"),
  websocketHistoryPanel: document.querySelector("#websocket-history-panel"),
  websocketFavoritesPanel: document.querySelector("#websocket-favorites-panel"),
  websocketFavoritesSearchInput: document.querySelector("#websocket-favorites-search-input"),
  websocketFavoritesList: document.querySelector("#websocket-favorites-list-panel"),
};

// 进制转换工具元素（延迟初始化）
let converterElements = {};

function initConverterElements() {
  Object.assign(converterElements, {
    decimalInput: document.querySelector("#decimal-input"),
    hexOutput: document.querySelector("#hex-output"),
    hexInput: document.querySelector("#hex-input"),
    decimalOutput: document.querySelector("#decimal-output"),
    convertDecimalButton: document.querySelector("#convert-decimal-button"),
    clearDecimalButton: document.querySelector("#clear-decimal-button"),
    convertHexButton: document.querySelector("#convert-hex-button"),
    clearHexButton: document.querySelector("#clear-hex-button"),
    // XOR 校验元素
    xorHexInput: document.querySelector("#xor-hex-input"),
    xorResultOutput: document.querySelector("#xor-result-output"),
    calcXorButton: document.querySelector("#calc-xor-button"),
    clearXorButton: document.querySelector("#clear-xor-button"),
    // ASCII 转换元素
    asciiTextInput: document.querySelector("#ascii-text-input"),
    asciiCodeOutput: document.querySelector("#ascii-code-output"),
    convertAsciiButton: document.querySelector("#convert-ascii-button"),
    clearAsciiButton: document.querySelector("#clear-ascii-button"),
    asciiCodeInput: document.querySelector("#ascii-code-input"),
    asciiTextOutput: document.querySelector("#ascii-text-output"),
    convertToTextButton: document.querySelector("#convert-to-text-button"),
    clearAsciiTextButton: document.querySelector("#clear-ascii-text-button"),
  });
}

// JSON 工具元素同样延迟初始化，避免后续调整页面结构时缺少节点导致整个渲染进程启动失败。
let jsonToolElements = {};

function initJsonToolElements() {
  Object.assign(jsonToolElements, {
    rawInput: document.querySelector("#json-raw-input"),
    treeOutput: document.querySelector("#json-tree-output"),
    status: document.querySelector("#json-format-status"),
    exportButton: document.querySelector("#export-json-button"),
    copyButton: document.querySelector("#copy-json-button"),
  });
}

let toastTimer = null;
let configSyncTimer = null;
let isResizingLayout = false;
let themeColorDialog = null;
let networkConnectionContextMenu = null;

const LAYOUT_STORAGE_KEY = "mqttDemo.sidebarWidth";
const THEME_COLOR_STORAGE_KEY = "mqttDemo.themeColor";
const DEFAULT_THEME_COLOR = "#0f766e";
const THEME_COLOR_PRESETS = ["#0f766e", "#2563eb", "#7c3aed", "#dc2626", "#ea580c", "#15803d", "#0891b2", "#334155"];
const MIN_SIDEBAR_WIDTH = 280;
const MAX_SIDEBAR_WIDTH = 620;

function closeNetworkConnectionContextMenu() {
  if (networkConnectionContextMenu) {
    networkConnectionContextMenu.remove();
    networkConnectionContextMenu = null;
  }
}

function bindEvents() {
  bindLayoutResizeEvents();
  restoreThemeColor();
  document.addEventListener("keydown", handleGlobalShortcuts);
  document.addEventListener("click", closeNetworkConnectionContextMenu);
  window.addEventListener("resize", closeNetworkConnectionContextMenu);
  elements.networkConnectionsTableBody?.closest(".network-table-wrap")?.addEventListener("scroll", closeNetworkConnectionContextMenu);

  // 右键菜单支持
  document.addEventListener("contextmenu", (event) => {
    if (event.target.closest("#network-connections-table-body")) {
      return;
    }

    const isInput = event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA" || event.target.isContentEditable;
    if (window.mqttApi && window.mqttApi.showContextMenu) {
      window.mqttApi.showContextMenu({ isInput });
    }
  });

  elements.toolNav.addEventListener("click", handleToolNavClick);
  elements.connectButton.addEventListener("click", handleConnectToggle);
  elements.serverToggleButton.addEventListener("click", handleServerToggle);
  // 此输入框支持选择本机 IP，也允许输入其他 MQTT 服务器地址；Broker 实际仍监听所有网卡。
  elements.serverLocalIpInput.addEventListener("change", renderConnectionState);
  elements.serverClientCountButton.addEventListener("click", () => {
    state.isServerClientPanelOpen = !state.isServerClientPanelOpen;
    renderServerClients();
  });
  elements.serverClientList.addEventListener("click", handleServerClientListClick);
  elements.addSubscriptionButton.addEventListener("click", handleAddSubscription);
  elements.subscriptionInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleAddSubscription();
    }
  });

  elements.filterTopicSelect.addEventListener("change", () => {
    state.filterTopic = elements.filterTopicSelect.value;
    renderLogs();
  });

  elements.filterRegexInput.addEventListener("input", () => {
    state.filterRegex = elements.filterRegexInput.value.trim();
    renderLogs();
  });

  elements.clearLogsButton.addEventListener("click", () => {
    state.logs = [];
    // 暂停期间的消息只是不打印，清空日志时也要一起清掉，避免恢复接收后旧消息重新出现。
    state.pendingLogs = [];
    state.formattedLogKeys.clear();
    renderLogs();
    showToast("日志已清空");
  });

  elements.pauseLogsButton.addEventListener("click", handleLogPauseToggle);

  elements.connectionModeTabs.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.connectionMode = button.dataset.mode;
      renderConnectionMode();
    });
  });

  elements.publishButton.addEventListener("click", handlePublish);
  elements.publishFormatButton.addEventListener("click", handlePublishFormat);
  elements.logList.addEventListener("click", handleLogListClick);
  elements.publishHistoryList.addEventListener("click", handlePublishHistoryClick);
  elements.publishHistorySearchInput.addEventListener("input", () => {
    state.publishHistorySearch = elements.publishHistorySearchInput.value.trim();
    // 搜索后从第一页重新展示，避免之前“加载更多”的偏移让结果看起来缺失。
    state.publishHistoryVisibleCount = 10;
    renderPublishHistory();
  });
  elements.publishHistoryLoadMoreButton.addEventListener("click", handlePublishHistoryLoadMore);

  elements.publishTabs.querySelectorAll("[data-publish-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.publishTab = button.dataset.publishTab;
      renderPublishTabs();
    });
  });

  elements.gitTabs.querySelectorAll("[data-git-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.gitTab = button.dataset.gitTab || "commands";
      renderGitTool();
    });
  });

  elements.gitSearchInput.addEventListener("input", () => {
    state.gitSearchText = elements.gitSearchInput.value.trim();
    renderGitTool();
  });

  elements.publishFavoritesList.addEventListener("click", handlePublishFavoritesClick);
  elements.publishFavoritesList.addEventListener("keydown", handlePublishFavoritesKeydown);
  elements.publishFavoritesSearchInput.addEventListener("input", () => {
    state.publishFavoritesSearch = elements.publishFavoritesSearchInput.value.trim();
    state.editingFavoriteNoteIndex = null;
    renderPublishFavorites();
  });

  elements.lanStartScanButton.addEventListener("click", handleLanScanStart);
  elements.lanStopScanButton?.addEventListener("click", handleLanScanStop);
  elements.lanSearchInput.addEventListener("input", () => {
    state.lanScan.search = elements.lanSearchInput.value.trim();
    renderLanScan();
  });
  elements.lanFilterTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-lan-filter]");
    if (!button) {
      return;
    }

    state.lanScan.filter = button.dataset.lanFilter || "all";
    renderLanScan();
  });
  elements.lanSortSelect?.addEventListener("change", () => {
    state.lanScan.sort = elements.lanSortSelect.value || "ip-asc";
    renderLanScan();
  });
  elements.lanViewToggle?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-lan-view]");
    if (!button) {
      return;
    }

    state.lanScan.view = button.dataset.lanView === "table" ? "table" : "card";
    // 视图偏好本地保存，避免每次进页面都要重新切换。
    try {
      window.localStorage.setItem("lan-view", state.lanScan.view);
    } catch {
      // 隐私模式下 localStorage 可能不可用，忽略即可。
    }
    renderLanScan();
  });
  for (const [element, key] of [
    [elements.lanProbeIcmp, "enableIcmp"],
    [elements.lanProbeTcp, "enableTcp"],
    [elements.lanProbeName, "resolveName"],
  ]) {
    element?.addEventListener("change", () => {
      state.lanScan.probeOptions = { ...state.lanScan.probeOptions, [key]: element.checked };
    });
  }
  elements.lanExportButton?.addEventListener("click", handleLanExport);
  elements.lanReloadButton?.addEventListener("click", async () => {
    if (state.lanScan.isScanning) {
      await handleLanScanStop();
    }
    handleLanScanStart();
  });
  elements.lanIpRangeInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleLanScanStart();
    }
  });
  elements.lanCopyButton?.addEventListener("click", handleLanCopyAll);
  elements.lanCardGrid?.addEventListener("click", handleLanDeviceCardClick);
  elements.lanCardGrid?.addEventListener("keydown", handleLanDeviceCardKeydown);
  elements.lanTableView?.addEventListener("click", handleLanDeviceTableClick);
  elements.lanDrawerClose?.addEventListener("click", closeLanDeviceDrawer);
  elements.lanDeviceDrawer?.addEventListener("click", handleLanDrawerClick);
  elements.lanDeviceDrawer?.addEventListener("submit", handleLanDrawerSubmit);
  elements.lanPortScanButton.addEventListener("click", handleLanPortScanStart);
  elements.lanPortInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleLanPortScanStart();
    }
  });
  elements.lanPortScanBackButton?.addEventListener("click", handleLanPortScanBack);
  elements.lanPortSearchInput?.addEventListener("input", () => {
    state.lanScan.portSearch = elements.lanPortSearchInput.value.trim();
    renderLanPortScan();
  });

  // 当前网络连接
  elements.refreshNetworkConnectionsButton?.addEventListener("click", handleRefreshNetworkConnections);
  elements.networkConnectionsTableBody?.addEventListener("contextmenu", handleNetworkConnectionContextMenu);
  elements.networkConnectionsTableBody?.closest("table")?.querySelector("thead")?.addEventListener("click", handleNetworkConnectionHeaderSort);
  elements.networkAutoRefreshCheckbox?.addEventListener("change", handleNetworkAutoRefreshToggle);
  elements.networkConnectionSearch?.addEventListener("input", () => {
    state.networkConnectionSearchText = elements.networkConnectionSearch.value.trim();
    renderNetworkConnection();
  });

  elements.tcpClientToggleButton.addEventListener("click", handleTcpClientToggle);
  elements.tcpClientPingButton.addEventListener("click", handleTcpClientPing);
  elements.tcpClientTargetModeSelect.addEventListener("change", () => {
    renderNetworkClientTargetModes();
    scheduleConfigSync();
  });
  elements.tcpServerToggleButton.addEventListener("click", handleTcpServerToggle);
  elements.udpClientToggleButton.addEventListener("click", handleUdpClientToggle);
  elements.udpClientPingButton.addEventListener("click", handleUdpClientPing);
  elements.udpClientTargetModeSelect.addEventListener("change", () => {
    renderNetworkClientTargetModes();
    scheduleConfigSync();
  });
  elements.udpServerToggleButton.addEventListener("click", handleUdpServerToggle);
  elements.networkSendButton.addEventListener("click", handleNetworkSend);
  elements.networkFormatButton.addEventListener("click", handleNetworkFormat);
  elements.broadcastPresetSelect.addEventListener("change", handleBroadcastPresetChange);
  elements.broadcastSendButton.addEventListener("click", handleBroadcastSend);
  elements.broadcastListenerToggleButton.addEventListener("click", handleBroadcastListenerToggle);
  elements.broadcastClearLogsButton.addEventListener("click", () => {
    state.broadcastLogs = [];
    renderBroadcastLogs();
  });
  elements.broadcastMessageInput.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.key === "Enter") {
      event.preventDefault();
      handleBroadcastSend();
    }
  });
  elements.httpRequestTabs.querySelectorAll("[data-http-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.httpTab = button.dataset.httpTab || "params";
      renderHttpTabs(state.httpTab);
    });
  });
  elements.httpHistoryList.addEventListener("click", handleHttpHistoryClick);
  elements.httpAddParamButton.addEventListener("click", () => addHttpKeyValueRow(elements.httpParamsList));
  elements.httpAddHeaderButton.addEventListener("click", () => addHttpKeyValueRow(elements.httpHeadersList));
  elements.httpSendButton.addEventListener("click", handleHttpSend);
  elements.httpClearResponseButton.addEventListener("click", clearHttpResponse);
  elements.httpUrlInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleHttpSend();
    }
  });
  elements.httpUrlInput.addEventListener("paste", () => {
    // 等待浏览器把剪贴板内容写入输入框后再解析 URL。
    setTimeout(() => syncHttpParamsFromUrl(), 0);
  });
  elements.httpUrlInput.addEventListener("change", syncHttpParamsFromUrl);
  elements.networkSendChannelSelect.addEventListener("change", renderNetworkSendTargets);
  elements.networkTabs.querySelectorAll("[data-network-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.networkTab = button.dataset.networkTab || "history";
      state.editingNetworkFavoriteNoteIndex = null;
      renderNetworkTabs();
    });
  });
  elements.networkLogList.addEventListener("click", handleNetworkLogListClick);
  elements.networkLogList.addEventListener("keydown", handleNetworkLogListKeydown);
  elements.networkFavoritesList.addEventListener("click", handleNetworkFavoritesClick);
  elements.networkFavoritesList.addEventListener("keydown", handleNetworkFavoritesKeydown);
  elements.networkFavoritesSearchInput.addEventListener("input", () => {
    state.networkFavoritesSearch = elements.networkFavoritesSearchInput.value.trim();
    state.editingNetworkFavoriteNoteIndex = null;
    renderNetworkFavorites();
  });
  elements.networkClearLogsButton.addEventListener("click", () => {
    state.networkLogs = [];
    renderNetworkLogs();
    showToast("TCP/UDP 日志已清空");
  });
  elements.websocketConnectButton.addEventListener("click", handleWebSocketConnectToggle);
  elements.websocketServerToggleButton.addEventListener("click", handleWebSocketServerToggle);
  elements.websocketSendButton.addEventListener("click", handleWebSocketSend);
  elements.websocketSendChannelSelect.addEventListener("change", () => {
    renderWebSocketSendTargets();
    scheduleConfigSync();
  });
  elements.websocketAddFavoriteButton.addEventListener("click", addCurrentWebSocketFavorite);
  elements.websocketLogList.addEventListener("click", handleWebSocketLogListClick);
  elements.websocketLogList.addEventListener("keydown", handleWebSocketLogListKeydown);
  elements.websocketFavoritesList.addEventListener("click", handleWebSocketFavoritesClick);
  elements.websocketFavoritesList.addEventListener("keydown", handleWebSocketFavoritesKeydown);
  elements.websocketTabs.querySelectorAll("[data-websocket-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.websocketTab = button.dataset.websocketTab || "history";
      state.editingWebSocketFavoriteNoteIndex = null;
      renderWebSocketTabs();
    });
  });
  elements.websocketFavoritesSearchInput.addEventListener("input", () => {
    state.websocketFavoritesSearch = elements.websocketFavoritesSearchInput.value.trim();
    state.editingWebSocketFavoriteNoteIndex = null;
    renderWebSocketFavorites();
  });
  elements.websocketClearLogsButton.addEventListener("click", () => {
    state.websocketLogs = [];
    renderWebSocketLogs();
    showToast("WebSocket 日志已清空");
  });
  elements.networkMessageInput.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.key === "Enter") {
      event.preventDefault();
      handleNetworkSend();
    }
  });
  elements.websocketMessageInput.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.key === "Enter") {
      event.preventDefault();
      handleWebSocketSend();
    }
  });

  window.mqttApi?.onTrayThemeColor?.(() => {
    openThemeColorPicker();
  });
  window.mqttApi?.onTrayAbout?.(() => {
    alert("春杰版本工具调试");
  });

  elements.lanDeviceTableBody.addEventListener("dblclick", async (event) => {
    const row = event.target.closest("[data-lan-device]");
    if (!row) {
      return;
    }

    try {
      await copyTextToClipboard(row.dataset.lanDevice || "");
      showToast("设备信息已复制");
    } catch {
      showToast("复制设备信息失败", true);
    }
  });

  initJsonToolElements();
  if (jsonToolElements.rawInput) {
    jsonToolElements.rawInput.addEventListener("input", handleJsonFormatInput);
  }
  if (jsonToolElements.treeOutput) {
    renderJsonTreeEmpty();
    jsonToolElements.treeOutput.addEventListener("click", handleJsonTreeClick);
  }
  if (jsonToolElements.exportButton) {
    jsonToolElements.exportButton.addEventListener("click", handleJsonExport);
  }
  if (jsonToolElements.copyButton) {
    jsonToolElements.copyButton.addEventListener("click", handleJsonCopy);
  }

  // 初始化进制转换工具元素并绑定事件
  initConverterElements();
  if (converterElements.convertDecimalButton) {
    converterElements.convertDecimalButton.addEventListener("click", handleDecimalToHex);
  }
  if (converterElements.clearDecimalButton) {
    converterElements.clearDecimalButton.addEventListener("click", () => {
      converterElements.decimalInput.value = "";
      converterElements.hexOutput.value = "";
    });
  }
  if (converterElements.convertHexButton) {
    converterElements.convertHexButton.addEventListener("click", handleHexToDecimal);
  }
  if (converterElements.clearHexButton) {
    converterElements.clearHexButton.addEventListener("click", () => {
      converterElements.hexInput.value = "";
      converterElements.decimalOutput.value = "";
    });
  }

  // XOR 校验工具事件绑定
  if (converterElements.calcXorButton) {
    converterElements.calcXorButton.addEventListener("click", handleCalcXOR);
  }
  if (converterElements.clearXorButton) {
    converterElements.clearXorButton.addEventListener("click", () => {
      converterElements.xorHexInput.value = "";
      converterElements.xorResultOutput.value = "";
    });
  }

  // ASCII 转换工具事件绑定
  if (converterElements.convertAsciiButton) {
    converterElements.convertAsciiButton.addEventListener("click", handleTextToAscii);
  }
  if (converterElements.clearAsciiButton) {
    converterElements.clearAsciiButton.addEventListener("click", () => {
      converterElements.asciiTextInput.value = "";
      converterElements.asciiCodeOutput.value = "";
    });
  }
  if (converterElements.convertToTextButton) {
    converterElements.convertToTextButton.addEventListener("click", handleAsciiToText);
  }
  if (converterElements.clearAsciiTextButton) {
    converterElements.clearAsciiTextButton.addEventListener("click", () => {
      converterElements.asciiCodeInput.value = "";
      converterElements.asciiTextOutput.value = "";
    });
  }

  [
    elements.serverInput,
    elements.portInput,
    elements.serverListenPortInput,
    elements.usernameInput,
    elements.passwordInput,
    elements.clientIdInput,
    elements.tcpClientHostInput,
    elements.tcpClientIpRangeInput,
    elements.tcpClientPortInput,
    elements.tcpServerPortInput,
    elements.udpClientHostInput,
    elements.udpClientIpRangeInput,
    elements.udpClientPortInput,
    elements.udpClientLocalPortInput,
    elements.udpServerPortInput,
    elements.websocketUrlInput,
    elements.websocketServerPortInput,
  ].forEach((input) => {
    input.addEventListener("input", scheduleConfigSync);
  });

  elements.networkMessageTypeSelect.addEventListener("change", scheduleConfigSync);
  elements.websocketMessageTypeSelect.addEventListener("change", scheduleConfigSync);
}

function bindLayoutResizeEvents() {
  restoreSidebarWidth();

  elements.layoutResizer.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(max-width: 1024px)").matches) {
      return;
    }

    event.preventDefault();
    isResizingLayout = true;
    elements.layoutResizer.classList.add("dragging");
    document.body.classList.add("is-resizing-layout");
    elements.layoutResizer.setPointerCapture(event.pointerId);
  });

  elements.layoutResizer.addEventListener("pointermove", (event) => {
    if (!isResizingLayout) {
      return;
    }

    updateSidebarWidthFromClientX(event.clientX);
  });

  elements.layoutResizer.addEventListener("pointerup", (event) => {
    if (!isResizingLayout) {
      return;
    }

    stopLayoutResize();
    elements.layoutResizer.releasePointerCapture(event.pointerId);
    localStorage.setItem(LAYOUT_STORAGE_KEY, String(getCurrentSidebarWidth()));
  });

  elements.layoutResizer.addEventListener("pointercancel", stopLayoutResize);
  elements.layoutResizer.addEventListener("lostpointercapture", stopLayoutResize);

  elements.layoutResizer.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    const nextWidth = clampSidebarWidth(getCurrentSidebarWidth() + direction * 20);
    setSidebarWidth(nextWidth);
    localStorage.setItem(LAYOUT_STORAGE_KEY, String(nextWidth));
  });
}

async function loadLanScanHistoryIfNeeded() {
  if (state.lanHistoryLoaded) return;
  state.lanHistoryLoaded = true;
  try {
    const payload = await window.mqttApi.loadLanScanHistory();
    if (payload?.lanScan) {
      applyLanScanPayload(payload.lanScan);
      renderLanScan();
    }
  } catch {
    // 加载历史失败不影响正常使用
  }
}

function handleToolNavClick(event) {
  const button = event.target.closest("[data-tool]");
  if (!button) {
    return;
  }

  state.activeTool = button.dataset.tool || "mqtt";
  renderActiveTool();
  syncNetworkAutoRefreshTimer();

  // 切换到网络连接工具时，自动加载数据
  if (state.activeTool === "network-connection") {
    handleRefreshNetworkConnections();
  }

  // 切换到局域网扫描工具时，按需加载历史记录，避免启动阻塞。
  if (state.activeTool === "lan") {
    loadLanScanHistoryIfNeeded();
  }
}

function handleGlobalShortcuts(event) {
  // ESC 优先关闭局域网设备详情抽屉，符合弹层交互习惯。
  if (event.key === "Escape" && state.lanScan.detailIp) {
    closeLanDeviceDrawer();
    return;
  }

  if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "q") {
    event.preventDefault();
    state.activeTool = "lan";
    renderActiveTool();
    syncNetworkAutoRefreshTimer();
    elements.lanIpRangeInput?.focus();
  }
}

function stopLayoutResize() {
  isResizingLayout = false;
  elements.layoutResizer.classList.remove("dragging");
  document.body.classList.remove("is-resizing-layout");
}

function restoreSidebarWidth() {
  const savedWidth = Number.parseInt(localStorage.getItem(LAYOUT_STORAGE_KEY) || "", 10);
  if (Number.isNaN(savedWidth)) {
    return;
  }

  setSidebarWidth(clampSidebarWidth(savedWidth));
}

function updateSidebarWidthFromClientX(clientX) {
  const shellRect = elements.appShell.getBoundingClientRect();
  const nextWidth = clampSidebarWidth(clientX - shellRect.left);
  setSidebarWidth(nextWidth);
}

function setSidebarWidth(width) {
  document.documentElement.style.setProperty("--sidebar-width", `${width}px`);
}

function getCurrentSidebarWidth() {
  const currentWidth = Number.parseInt(
    getComputedStyle(document.documentElement).getPropertyValue("--sidebar-width"),
    10
  );
  return Number.isNaN(currentWidth) ? 360 : currentWidth;
}

function clampSidebarWidth(width) {
  const shellWidth = elements.appShell.getBoundingClientRect().width;
  const maxByViewport = Math.max(MIN_SIDEBAR_WIDTH, shellWidth - 520);
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), Math.min(MAX_SIDEBAR_WIDTH, maxByViewport));
}

async function bootstrap() {
  bindEvents();

  // 恢复上次选择的设备列表视图（卡片 / 表格）。
  try {
    const savedLanView = window.localStorage.getItem("lan-view");
    if (savedLanView === "table" || savedLanView === "card") {
      state.lanScan.view = savedLanView;
    }
  } catch {
    // localStorage 不可用时保持默认卡片视图。
  }

  window.mqttApi.onStateChange((payload) => {
    applyState(payload);
    renderAll();
  });

  window.mqttApi.onLog((payload) => {
    if (isWebSocketLog(payload)) {
      state.websocketLogs.unshift(normalizeWebSocketLog(payload));
      renderWebSocketLogs();
      return;
    }

    if (isNetworkLog(payload)) {
      state.networkLogs.unshift(normalizeNetworkLog(payload));
      renderNetworkLogs();
      return;
    }

    if (isBroadcastLog(payload)) {
      state.broadcastLogs.unshift(payload);
      renderBroadcastLogs();
      return;
    }

    if (state.isLogPaused) {
      state.pendingLogs.push(payload);
      return;
    }

    state.logs.unshift(payload);
    renderLogs();
  });

  window.mqttApi.onLanScanProgress?.((payload) => {
    applyLanScanPayload(payload);
    // 端口扫描进行中时，进度条由 updateLanCardPortScanProgress 定向更新，
    // 避免 renderLanScan 全量重建卡片网格导致抖动。
    if (!state.lanScan.portScanningIps.size) {
      renderLanScan();
    }
  });

  window.mqttApi.onLanScanDone?.((payload) => {
    applyLanScanPayload(payload);
    renderLanScan();
    showToast(payload?.aborted ? "扫描已停止" : "扫描完成");
  });

  const initialState = await window.mqttApi.getInitialState();
  applyState(initialState);
  if (!initialState.config?.clientId) {
    await window.mqttApi.updateConfig(getConnectionPayload());
  }
  renderAll();
  syncNetworkAutoRefreshTimer();
  window.mqttApi.notifyRendererReady?.();
}

function applyState(nextState) {
  state.isConnected = Boolean(nextState.isConnected);
  state.isServerRunning = Boolean(nextState.isServerRunning);
  state.isMqttServerAuthEnabled = Boolean(nextState.isMqttServerAuthEnabled);
  state.serverClients = Array.isArray(nextState.serverClients) ? nextState.serverClients : [];
  state.serverClientCount = Number(nextState.serverClientCount ?? state.serverClients.length) || 0;
  state.tcpClientConnected = Boolean(nextState.tcpClientConnected);
  state.isTcpServerRunning = Boolean(nextState.isTcpServerRunning);
  state.tcpServerClients = Array.isArray(nextState.tcpServerClients) ? nextState.tcpServerClients : [];
  state.udpClientReady = Boolean(nextState.udpClientReady);
  state.isUdpServerRunning = Boolean(nextState.isUdpServerRunning);
  state.isBroadcastListenerRunning = Boolean(nextState.isBroadcastListenerRunning);
  state.publishHistory = Array.isArray(nextState.publishHistory) ? nextState.publishHistory : [];
  state.httpHistory = Array.isArray(nextState.httpHistory) ? nextState.httpHistory : [];
  state.favorites = Array.isArray(nextState.favorites) ? nextState.favorites : [];
  state.webSocketConnected = Boolean(nextState.webSocketConnected);
  state.isWebSocketServerRunning = Boolean(nextState.isWebSocketServerRunning);
  state.webSocketServerClients = Array.isArray(nextState.webSocketServerClients) ? nextState.webSocketServerClients : [];
  state.publishHistoryVisibleCount = Math.min(
    Math.max(state.publishHistoryVisibleCount, 10),
    Math.max(state.publishHistory.length, 10)
  );
  if (!state.serverClients.some((client) => client.id === state.selectedServerClientId)) {
    state.selectedServerClientId = "";
  }
  state.localIp = nextState.localIp || "未找到";
  state.localIps = Array.isArray(nextState.localIps) ? nextState.localIps : [];
  state.configPath = nextState.configPath || "";
  state.subscriptions = [...(nextState.config?.subscriptions || [])];
  applyLanScanPayload(nextState.lanScan || {});
  const clientId = nextState.config?.clientId || createDefaultClientId();

  elements.serverInput.value = nextState.config?.server || "";
  elements.portInput.value = String(nextState.config?.port || 1883);
  elements.serverListenPortInput.value = String(nextState.config?.serverListenPort || 1883);
  elements.usernameInput.value = nextState.config?.username || "";
  elements.passwordInput.value = nextState.config?.password || "";
  elements.clientIdInput.value = clientId;
  elements.tcpClientHostInput.value = nextState.config?.tcpClientHost || "";
  elements.tcpClientTargetModeSelect.value = normalizeNetworkTargetMode(nextState.config?.tcpClientTargetMode);
  elements.tcpClientIpRangeInput.value = nextState.config?.tcpClientIpRange || "";
  elements.tcpClientPortInput.value = String(nextState.config?.tcpClientPort || 9000);
  elements.tcpServerPortInput.value = String(nextState.config?.tcpServerListenPort || 9000);
  elements.udpClientHostInput.value = nextState.config?.udpClientHost || "";
  elements.udpClientTargetModeSelect.value = normalizeNetworkTargetMode(nextState.config?.udpClientTargetMode);
  elements.udpClientIpRangeInput.value = nextState.config?.udpClientIpRange || "";
  elements.udpClientPortInput.value = String(nextState.config?.udpClientPort || 9000);
  elements.udpClientLocalPortInput.value = nextState.config?.udpClientLocalPort ? String(nextState.config.udpClientLocalPort) : "";
  elements.udpServerPortInput.value = String(nextState.config?.udpServerListenPort || 9000);
  elements.broadcastListenPortInput.value = String(nextState.config?.broadcastListenPort || 9000);
  elements.websocketUrlInput.value = nextState.config?.websocketUrl || "ws://localhost:8080";
  elements.websocketServerPortInput.value = String(nextState.config?.websocketServerListenPort || 8081);
  elements.websocketMessageTypeSelect.value = String(nextState.config?.websocketMessageType ?? 1);
  elements.networkMessageTypeSelect.value = String(nextState.config?.networkSendType ?? 1);
}

function renderAll() {
  renderActiveTool();
  renderConnectionState();
  renderServerClients();
  renderConnectionMode();
  renderSubscriptions();
  renderFilterTopics();
  renderPublishTopics();
  renderPublishTabs();
  renderLogPauseButton();
  renderLogs();
  renderGitTool();
  renderBroadcastPreset();
  renderBroadcastListenerState();
  renderBroadcastLogs();
  renderHttpTool();
  renderNetworkState();
  renderNetworkClientTargetModes();
  renderNetworkLogs();
  renderNetworkTabs();
  renderWebSocketState();
  renderWebSocketTabs();
  renderWebSocketLogs();
  renderLanScan();
  renderNetworkConnection();
}

function renderActiveTool() {
  document.querySelectorAll("[data-tool]").forEach((button) => {
    button.classList.toggle("active", button.dataset.tool === state.activeTool);
  });

  document.querySelectorAll("[data-tool-view]").forEach((view) => {
    view.classList.toggle("active", view.dataset.toolView === state.activeTool);
  });
}

function renderConnectionState() {
  elements.localIpInput.value = state.localIp;
  const currentServerIp = elements.serverLocalIpInput.value.trim();
  const serverIpOptions = document.querySelector("#server-local-ip-options");
  if (serverIpOptions) {
    serverIpOptions.innerHTML = state.localIps.length
      ? state.localIps.map((entry) => {
        const details = [entry.interfaceName, entry.mac].filter(Boolean).map(escapeHtml).join(" / ");
        return `<option value="${escapeHtml(entry.address)}">${escapeHtml(entry.address)}${details ? `（${details}）` : ""}</option>`;
      }).join("")
      : '<option value="">未找到可用 IPv4</option>';
  }
  elements.serverLocalIpInput.value = currentServerIp || state.localIps[0]?.address || "";
  elements.configPath.textContent = state.configPath ? `配置文件：${state.configPath}` : "";
  elements.connectButton.textContent = state.isConnected ? "断开连接" : "连接";
  elements.serverToggleButton.textContent = state.isServerRunning ? "停止服务器" : "启动服务器";
  elements.serverToggleButton.className = state.isServerRunning ? "ghost-button" : "secondary-button";
  elements.serverStatusText.textContent = state.isServerRunning
    ? `服务端已启动，可连接地址：${elements.serverLocalIpInput.value || state.localIp}:${elements.serverListenPortInput.value || "1883"}${state.isMqttServerAuthEnabled ? "，已启用认证" : ""}`
    : "服务端未启动";
  elements.serverClientCountButton.textContent = `当前客户端连接数：${state.serverClientCount}`;
  elements.serverClientCountButton.disabled = !state.isServerRunning;
  renderConnectionBadge();
}

function renderServerClients() {
  elements.serverClientPanel.hidden = !state.isServerClientPanelOpen;

  if (!state.isServerClientPanelOpen) {
    return;
  }

  if (!state.isServerRunning) {
    elements.serverClientList.innerHTML = '<div class="server-client-empty">服务端未启动</div>';
    elements.serverClientDetail.hidden = true;
    elements.serverClientDetail.innerHTML = "";
    return;
  }

  if (!state.serverClients.length) {
    elements.serverClientList.innerHTML = '<div class="server-client-empty">暂无客户端连接</div>';
    elements.serverClientDetail.hidden = true;
    elements.serverClientDetail.innerHTML = "";
    return;
  }

  elements.serverClientList.innerHTML = state.serverClients
    .map((client) => {
      const address = [client.remoteAddress, client.remotePort].filter(Boolean).join(":") || "地址未知";
      const isSelected = client.id === state.selectedServerClientId;
      const durationSeconds = getServerClientDurationSeconds(client);

      return `
        <button type="button" class="server-client-item${isSelected ? " active" : ""}" data-client-id="${escapeHtml(client.id)}">
          <span class="server-client-id" title="${escapeHtml(client.id)}">${escapeHtml(client.id)}</span>
          <span class="server-client-meta">${escapeHtml(address)} · ${formatDuration(durationSeconds)}</span>
        </button>
      `;
    })
    .join("");

  const selectedClient = state.serverClients.find((client) => client.id === state.selectedServerClientId);
  if (!selectedClient) {
    elements.serverClientDetail.hidden = true;
    elements.serverClientDetail.innerHTML = "";
    return;
  }

  elements.serverClientDetail.hidden = false;
  elements.serverClientDetail.innerHTML = renderServerClientDetail(selectedClient);
}

function renderServerClientDetail(client) {
  const subscriptions = Array.isArray(client.subscriptions) ? client.subscriptions : [];
  const durationSeconds = getServerClientDurationSeconds(client);
  const subscriptionHtml = subscriptions.length
    ? subscriptions
        .map((subscription) => `
          <li>
            <span title="${escapeHtml(subscription.topic)}">${escapeHtml(subscription.topic)}</span>
            <strong>QoS ${escapeHtml(subscription.qos ?? 0)}</strong>
          </li>
        `)
        .join("")
    : '<li class="server-client-subscription-empty">暂无订阅主题</li>';

  return `
    <div class="server-client-detail-header">
      <strong title="${escapeHtml(client.id)}">${escapeHtml(client.id)}</strong>
      <span>${escapeHtml(getMqttVersionName(client.protocolVersion))}</span>
    </div>
    <dl class="server-client-detail-grid">
      <div>
        <dt>远端地址</dt>
        <dd>${escapeHtml([client.remoteAddress, client.remotePort].filter(Boolean).join(":") || "未知")}</dd>
      </div>
      <div>
        <dt>连接时间</dt>
        <dd>${escapeHtml(formatDateTime(client.connectedAt))}</dd>
      </div>
      <div>
        <dt>在线时长</dt>
        <dd>${escapeHtml(formatDuration(durationSeconds))}</dd>
      </div>
      <div>
        <dt>Clean Session</dt>
        <dd>${client.clean ? "是" : "否"}</dd>
      </div>
    </dl>
    <div class="server-client-subscriptions">
      <div class="server-client-subscriptions-title">订阅主题（${subscriptions.length}）</div>
      <ul>${subscriptionHtml}</ul>
    </div>
  `;
}

function getServerClientDurationSeconds(client) {
  const connectedAtMs = new Date(client?.connectedAt).getTime();
  if (Number.isNaN(connectedAtMs)) {
    return Number(client?.durationSeconds) || 0;
  }

  return Math.max(0, Math.floor((Date.now() - connectedAtMs) / 1000));
}

function handleServerClientListClick(event) {
  const button = event.target.closest(".server-client-item");
  if (!button) {
    return;
  }

  const clientId = button.dataset.clientId || "";
  // 再次点击同一个客户端时收起详情，便于快速回到只看列表的状态。
  state.selectedServerClientId = state.selectedServerClientId === clientId ? "" : clientId;
  renderServerClients();
}

function renderConnectionMode() {
  elements.connectionModeTabs.querySelectorAll("[data-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.connectionMode);
  });

  elements.clientConnectionPanel.classList.toggle("active", state.connectionMode === "client");
  elements.serverConnectionPanel.classList.toggle("active", state.connectionMode === "server");
  renderConnectionBadge();
}

function renderConnectionBadge() {
  const isClientMode = state.connectionMode === "client";
  const isActive = isClientMode ? state.isConnected : state.isServerRunning;

  elements.connectionBadge.textContent = isClientMode
    ? (state.isConnected ? "已连接" : "未连接")
    : (state.isServerRunning ? "运行中" : "未启动");
  elements.connectionBadge.classList.toggle("connected", isActive);
  elements.connectionBadge.classList.toggle("disconnected", !isActive);
}

function renderNetworkState() {
  setStatusBadge(elements.tcpClientBadge, state.tcpClientConnected, state.tcpClientConnected ? "已连接" : "未连接");
  setStatusBadge(elements.tcpServerBadge, state.isTcpServerRunning, state.isTcpServerRunning ? "运行中" : "未启动");
  setStatusBadge(elements.udpClientBadge, state.udpClientReady, state.udpClientReady ? "已打开" : "未打开");
  setStatusBadge(elements.udpServerBadge, state.isUdpServerRunning, state.isUdpServerRunning ? "运行中" : "未启动");

  elements.tcpClientToggleButton.textContent = state.tcpClientConnected ? "断开连接" : "连接";
  elements.tcpClientToggleButton.className = state.tcpClientConnected ? "ghost-button" : "primary-button";
  elements.tcpServerToggleButton.textContent = state.isTcpServerRunning ? "停止服务端" : "启动服务端";
  elements.tcpServerToggleButton.className = state.isTcpServerRunning ? "ghost-button" : "secondary-button";
  elements.udpClientToggleButton.textContent = state.udpClientReady ? "关闭客户端" : "打开客户端";
  elements.udpClientToggleButton.className = state.udpClientReady ? "ghost-button" : "primary-button";
  elements.udpServerToggleButton.textContent = state.isUdpServerRunning ? "停止服务端" : "启动服务端";
  elements.udpServerToggleButton.className = state.isUdpServerRunning ? "ghost-button" : "secondary-button";

  elements.tcpServerStatusText.textContent = state.isTcpServerRunning
    ? `TCP 服务端已启动：${state.localIp}:${elements.tcpServerPortInput.value || "9000"}，客户端 ${state.tcpServerClients.length} 个`
    : "TCP 服务端未启动";
  elements.udpServerStatusText.textContent = state.isUdpServerRunning
    ? `UDP 服务端已启动：${state.localIp}:${elements.udpServerPortInput.value || "9000"}`
    : "UDP 服务端未启动";

  renderNetworkSendTargets();
  renderNetworkClientTargetModes();
}

function setStatusBadge(element, isActive, text) {
  element.textContent = text;
  element.classList.toggle("connected", isActive);
  element.classList.toggle("disconnected", !isActive);
}

function renderNetworkSendTargets() {
  const channel = elements.networkSendChannelSelect.value;
  elements.networkTcpServerTargetRow.hidden = channel !== "tcp-server";
  elements.networkUdpServerTargetRow.hidden = channel !== "udp-server";

  if (channel === "tcp-server") {
    const options = ['<option value="">全部客户端</option>']
      .concat(state.tcpServerClients.map((client) => {
        const label = `${client.remoteAddress || "未知"}:${client.remotePort || ""}`;
        return `<option value="${escapeHtml(client.id)}">${escapeHtml(label)}</option>`;
      }));
    elements.networkTcpClientTargetSelect.innerHTML = options.join("");
  }
}

function renderNetworkClientTargetModes() {
  const isTcpRangeMode = getTcpClientTargetMode() === "range";
  const isUdpRangeMode = getUdpClientTargetMode() === "range";

  elements.tcpClientHostField.hidden = isTcpRangeMode;
  elements.tcpClientIpRangeField.hidden = !isTcpRangeMode;
  elements.tcpClientToggleButton.hidden = isTcpRangeMode;
  elements.tcpClientBadge.textContent = isTcpRangeMode
    ? "IP 段"
    : state.tcpClientConnected ? "已连接" : "未连接";
  elements.tcpClientBadge.classList.toggle("connected", isTcpRangeMode || state.tcpClientConnected);
  elements.tcpClientBadge.classList.toggle("disconnected", !isTcpRangeMode && !state.tcpClientConnected);

  elements.udpClientHostField.hidden = isUdpRangeMode;
  elements.udpClientIpRangeField.hidden = !isUdpRangeMode;
  elements.udpClientBadge.textContent = isUdpRangeMode
    ? state.udpClientReady ? "群发就绪" : "未打开"
    : state.udpClientReady ? "已打开" : "未打开";
  elements.udpClientBadge.classList.toggle("connected", state.udpClientReady);
  elements.udpClientBadge.classList.toggle("disconnected", !state.udpClientReady);
}

function renderSubscriptions() {
  elements.subscriptionCount.textContent = String(state.subscriptions.length);

  if (state.subscriptions.length === 0) {
    elements.subscriptionList.innerHTML = '<div class="log-empty">暂时没有订阅主题</div>';
    return;
  }

  elements.subscriptionList.innerHTML = state.subscriptions
    .map(
      (topic) => `
        <div class="subscription-item">
          <strong title="${escapeHtml(topic)}">${escapeHtml(topic)}</strong>
          <button type="button" data-topic="${escapeHtml(topic)}">删除</button>
        </div>
      `
    )
    .join("");

  elements.subscriptionList.querySelectorAll("button[data-topic]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await window.mqttApi.removeSubscription(button.dataset.topic);
        showToast("订阅已删除");
      } catch (error) {
        showToast(error.message || "删除订阅失败", true);
      }
    });
  });
}

function renderFilterTopics() {
  const topics = ["全部", ...state.subscriptions];
  const currentValue = topics.includes(state.filterTopic) ? state.filterTopic : "全部";
  state.filterTopic = currentValue;

  elements.filterTopicSelect.innerHTML = topics
    .map((topic) => `<option value="${escapeHtml(topic)}">${escapeHtml(topic)}</option>`)
    .join("");
  elements.filterTopicSelect.value = currentValue;
}

function renderPublishTopics() {
  const options = state.subscriptions
    .map((topic) => `<option value="${escapeHtml(topic)}"></option>`)
    .join("");

  elements.subscriptionOptions.innerHTML = options;

  if (!elements.publishTopicInput.value && state.subscriptions[0]) {
    elements.publishTopicInput.value = state.subscriptions[0];
  }
}

function renderPublishTabs() {
  elements.publishTabs.querySelectorAll("[data-publish-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.publishTab === state.publishTab);
  });

  elements.publishComposePanel.classList.toggle("active", state.publishTab === "compose");
  elements.publishHistoryPanel.classList.toggle("active", state.publishTab === "history");
  elements.publishFavoritesPanel.classList.toggle("active", state.publishTab === "favorites");

  if (state.publishTab === "history") {
    renderPublishHistory();
  } else if (state.publishTab === "favorites") {
    renderPublishFavorites();
  }
}

function renderGitTool() {
  if (elements.gitSearchInput && elements.gitSearchInput.value !== state.gitSearchText) {
    elements.gitSearchInput.value = state.gitSearchText;
  }

  renderGitTabs();
  renderGitCommands();
  renderGitScenarios();
}

function renderGitTabs() {
  elements.gitTabs.querySelectorAll("[data-git-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.gitTab === state.gitTab);
  });

  elements.gitCommandPanel.classList.toggle("active", state.gitTab === "commands");
  elements.gitScenarioPanel.classList.toggle("active", state.gitTab === "scenes");
}

function renderGitCommands() {
  const keyword = normalizeGitSearchText(state.gitSearchText);
  const filteredGroups = getFilteredGitCommandGroups(keyword);
  const commandCount = filteredGroups.reduce((total, group) => total + group.commands.length, 0);

  if (state.gitTab !== "commands") {
    return;
  }

  elements.gitMatchCount.textContent = `共 ${commandCount} 条`;

  if (!commandCount) {
    elements.gitCommandGroups.innerHTML = '<div class="git-empty">没有找到匹配的 Git 命令</div>';
    return;
  }

  elements.gitCommandGroups.innerHTML = filteredGroups
    .map((group) => `
      <section class="git-command-section">
        <h3>${escapeHtml(group.title)}</h3>
        <div class="git-table-wrap">
          <table class="git-table">
            <thead>
              <tr>
                <th>命令</th>
                <th>白话解释</th>
                <th>典型使用场景</th>
              </tr>
            </thead>
            <tbody>
              ${group.commands.map((item) => `
                <tr>
                  <td><code class="git-command-code">${escapeHtml(item.command)}</code></td>
                  <td>${escapeHtml(item.useCase)}</td>
                  <td>${escapeHtml(item.explanation)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `)
    .join("");
}

function renderGitScenarios() {
  const keyword = normalizeGitSearchText(state.gitSearchText);
  const filteredScenarios = GIT_SCENARIOS.filter((item) => gitScenarioMatches(item, keyword));

  if (state.gitTab !== "scenes") {
    return;
  }

  elements.gitMatchCount.textContent = `共 ${filteredScenarios.length} 个场景`;

  if (!filteredScenarios.length) {
    elements.gitScenarioList.innerHTML = '<div class="git-empty">没有找到匹配的场景命令</div>';
    return;
  }

  // 场景命令用 details/summary 做折叠，搜索时自动展开命中的项，方便快速定位。
  elements.gitScenarioList.innerHTML = filteredScenarios
    .map((item) => `
      <details class="git-scenario-item" ${keyword ? "open" : ""}>
        <summary class="git-scenario-summary">
          <span class="git-scenario-title">${escapeHtml(item.title)}</span>
          <span class="git-scenario-meta">${escapeHtml(item.useCase)}</span>
        </summary>
        <div class="git-scenario-body">
          <p class="git-scenario-explanation">${escapeHtml(item.explanation)}</p>
          <div class="git-scenario-step-list">
            ${item.steps.map((step, index) => `
              <div class="git-scenario-step">
                <div class="git-scenario-step-head">
                  <span class="git-scenario-step-index">步骤 ${index + 1}</span>
                  <code class="git-scenario-command">${escapeHtml(step.command)}</code>
                </div>
                <p class="git-scenario-step-desc">${escapeHtml(step.description)}</p>
              </div>
            `).join("")}
          </div>
        </div>
      </details>
    `)
    .join("");
}

function renderBroadcastPreset() {
  if (!elements.broadcastPresetSelect || !elements.broadcastHostInput) {
    return;
  }

  const preset = elements.broadcastPresetSelect.value;
  elements.broadcastHostInput.readOnly = preset !== "custom";
  if (preset !== "custom") {
    elements.broadcastHostInput.value = preset;
  }
}

function handleBroadcastPresetChange() {
  renderBroadcastPreset();
}

async function handleBroadcastSend() {
  const host = elements.broadcastHostInput.value.trim();
  const port = Number(elements.broadcastPortInput.value);
  const message = elements.broadcastMessageInput.value;

  if (!host) {
    showToast("请输入广播地址", true);
    elements.broadcastHostInput.focus();
    return;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    showToast("广播端口必须是 1-65535", true);
    elements.broadcastPortInput.focus();
    return;
  }
  if (!message) {
    showToast("请输入广播内容", true);
    elements.broadcastMessageInput.focus();
    return;
  }

  try {
    elements.broadcastSendButton.disabled = true;
    const result = await window.mqttApi.sendBroadcast({
      host,
      port,
      messageType: Number(elements.broadcastMessageTypeSelect.value),
      message,
    });
    showToast(`广播已发送：${result.host}:${result.port}`);
  } catch (error) {
    showToast(error.message || "广播发送失败", true);
  } finally {
    elements.broadcastSendButton.disabled = false;
  }
}

async function handleBroadcastListenerToggle() {
  const isRunning = Boolean(state.isBroadcastListenerRunning);
  try {
    elements.broadcastListenerToggleButton.disabled = true;
    if (isRunning) {
      await window.mqttApi.stopBroadcastListener();
      showToast("广播监听已停止");
      return;
    }

    const port = Number(elements.broadcastListenPortInput.value);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      showToast("广播监听端口必须是 1-65535", true);
      elements.broadcastListenPortInput.focus();
      return;
    }

    await window.mqttApi.startBroadcastListener({ port });
    showToast(`广播监听已启动：${port}`);
  } catch (error) {
    showToast(error.message || "广播监听操作失败", true);
  } finally {
    elements.broadcastListenerToggleButton.disabled = false;
  }
}

function renderBroadcastListenerState() {
  const isRunning = Boolean(state.isBroadcastListenerRunning);
  setStatusBadge(elements.broadcastListenerBadge, isRunning, isRunning ? "监听中" : "未监听");
  elements.broadcastListenerToggleButton.textContent = isRunning ? "停止监听" : "开始监听";
  elements.broadcastListenerToggleButton.className = isRunning ? "ghost-button" : "secondary-button";
  elements.broadcastListenPortInput.disabled = isRunning;
}

function renderBroadcastLogs() {
  elements.broadcastLogCount.textContent = String(state.broadcastLogs.length);
  if (!state.broadcastLogs.length) {
    elements.broadcastLogList.innerHTML = '<div class="log-empty">暂无广播记录</div>';
    return;
  }

  elements.broadcastLogList.innerHTML = state.broadcastLogs.map((item) => {
    const timeText = new Date(item.time).toLocaleTimeString("zh-CN", { hour12: false });
    const isSent = Boolean(item.isSent);
    return `
      <article class="log-item${isSent ? " sent" : ""}">
        <div class="log-meta">
          <span>[${timeText}] [${isSent ? "发送" : "接收"}] [${escapeHtml(item.topic)}] [来源: ${escapeHtml(item.clientId || "未知")} ]</span>
          <span>${isSent ? getMessageTypeName(item.messageType) : "自动解析"}</span>
        </div>
        <div class="log-body">
          <pre class="log-message">${escapeHtml(item.message ?? "")}</pre>
        </div>
      </article>
    `;
  }).join("");
}

function renderHttpTool() {
  renderHttpTabs(state.httpTab);
  renderHttpHistory();
  if (!elements.httpParamsList.children.length) {
    addHttpKeyValueRow(elements.httpParamsList);
  }
  if (!elements.httpHeadersList.children.length) {
    addHttpKeyValueRow(elements.httpHeadersList);
  }
}

function renderHttpTabs(tabName) {
  const activeTab = ["params", "headers", "body", "history"].includes(tabName) ? tabName : "params";
  elements.httpRequestTabs.querySelectorAll("[data-http-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.httpTab === activeTab);
  });
  elements.httpParamsPanel.classList.toggle("active", activeTab === "params");
  elements.httpHeadersPanel.classList.toggle("active", activeTab === "headers");
  elements.httpBodyPanel.classList.toggle("active", activeTab === "body");
  elements.httpHistoryPanel.classList.toggle("active", activeTab === "history");
}

function renderHttpHistory() {
  if (!state.httpHistory.length) {
    elements.httpHistoryList.innerHTML = '<div class="log-empty">暂无历史请求</div>';
    return;
  }

  elements.httpHistoryList.innerHTML = state.httpHistory.map((item, index) => {
    const timeText = formatDateTime(item.time);
    const statusText = item.statusCode ? `${item.statusCode} ${item.statusMessage || ""}`.trim() : "未记录响应";
    return `
      <article class="http-history-item">
        <div class="http-history-content">
          <div class="http-history-meta">
            <strong class="http-history-method">${escapeHtml(item.method)}</strong>
            <span>${escapeHtml(statusText)} · ${escapeHtml(timeText)}</span>
          </div>
          <code class="http-history-url">${escapeHtml(item.url)}</code>
        </div>
        <div class="http-history-actions">
          <button type="button" class="secondary-button" data-http-history-load="${index}">载入编辑</button>
          <button type="button" class="ghost-button" data-http-history-delete="${index}">删除</button>
        </div>
      </article>
    `;
  }).join("");
}

async function handleHttpHistoryClick(event) {
  const loadButton = event.target.closest("[data-http-history-load]");
  if (loadButton) {
    loadHttpHistoryItem(Number(loadButton.dataset.httpHistoryLoad));
    return;
  }

  const deleteButton = event.target.closest("[data-http-history-delete]");
  if (!deleteButton) {
    return;
  }

  const historyIndex = Number(deleteButton.dataset.httpHistoryDelete);
  if (!state.httpHistory[historyIndex]) {
    return;
  }

  state.httpHistory.splice(historyIndex, 1);
  try {
    state.httpHistory = await window.mqttApi.saveHttpHistory(state.httpHistory);
    renderHttpHistory();
    showToast("历史请求已删除");
  } catch (error) {
    showToast(error.message || "删除历史请求失败", true);
  }
}

function loadHttpHistoryItem(historyIndex) {
  const item = state.httpHistory[historyIndex];
  if (!item) {
    showToast("历史请求已变化，请重新选择", true);
    return;
  }

  elements.httpMethodSelect.value = item.method || "GET";
  elements.httpUrlInput.value = item.url || "";
  let historyParams = item.params || {};
  if (!Object.keys(historyParams).length) {
    try {
      historyParams = Object.fromEntries(new URL(item.url || "").searchParams.entries());
    } catch {
      historyParams = {};
    }
  }
  elements.httpParamsList.innerHTML = "";
  Object.entries(historyParams).forEach(([key, value]) => {
    addHttpKeyValueRow(elements.httpParamsList, key, value);
  });
  if (!elements.httpParamsList.children.length) {
    addHttpKeyValueRow(elements.httpParamsList);
  }
  elements.httpHeadersList.innerHTML = "";
  Object.entries(item.headers || {}).forEach(([key, value]) => {
    addHttpKeyValueRow(elements.httpHeadersList, key, value);
  });
  if (!elements.httpHeadersList.children.length) {
    addHttpKeyValueRow(elements.httpHeadersList);
  }
  elements.httpBodyInput.value = item.body || "";
  state.httpTab = "params";
  renderHttpTabs("params");
  elements.httpUrlInput.focus();
  showToast("历史请求已载入，可编辑后再次发送");
}

function addHttpKeyValueRow(container, key = "", value = "") {
  const row = document.createElement("div");
  row.className = "http-key-value-row";
  row.innerHTML = `
    <input type="text" class="http-key-input" placeholder="Key" value="${escapeHtml(key)}" />
    <input type="text" class="http-value-input" placeholder="Value" value="${escapeHtml(value)}" />
    <button type="button" class="ghost-button http-remove-row-button" aria-label="删除此行">删除</button>
  `;
  row.querySelector(".http-remove-row-button").addEventListener("click", () => row.remove());
  container.appendChild(row);
}

function getHttpKeyValueEntries(container) {
  return [...container.querySelectorAll(".http-key-value-row")].reduce((result, row) => {
    const key = row.querySelector(".http-key-input")?.value.trim();
    const value = row.querySelector(".http-value-input")?.value ?? "";
    if (key) {
      result[key] = value;
    }
    return result;
  }, {});
}

function syncHttpParamsFromUrl() {
  const rawUrl = elements.httpUrlInput.value.trim();
  if (!rawUrl || !rawUrl.includes("?")) {
    return;
  }

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return;
  }

  if (!url.search) {
    return;
  }

  const queryEntries = [...url.searchParams.entries()];
  if (!queryEntries.length) {
    return;
  }

  // URL 粘贴后以 URL 中的查询参数为准，清掉空行，避免发送时出现重复参数。
  elements.httpParamsList.innerHTML = "";
  queryEntries.forEach(([key, value]) => {
    addHttpKeyValueRow(elements.httpParamsList, key, value);
  });
  renderHttpTabs("params");
}

async function handleHttpSend() {
  clearHttpResponse();
  const rawUrl = elements.httpUrlInput.value.trim();
  const method = elements.httpMethodSelect.value;
  if (!rawUrl) {
    showToast("请输入请求 URL", true);
    elements.httpUrlInput.focus();
    return;
  }

  try {
    const url = new URL(rawUrl);
    const params = getHttpKeyValueEntries(elements.httpParamsList);
    // 先清空 URL 自带的查询参数，再以 Params 面板内容生成最终查询串。
    [...url.searchParams.keys()].forEach((key) => url.searchParams.delete(key));
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

    const headers = getHttpKeyValueEntries(elements.httpHeadersList);
    const body = elements.httpBodyInput.value;
    elements.httpSendButton.disabled = true;
    elements.httpResponseStatus.textContent = "请求中";
    elements.httpResponseStatus.className = "status-badge";
    elements.httpResponseMeta.textContent = "正在等待服务器响应";

    const response = await window.mqttApi.sendHttpRequest({
      method,
      url: url.toString(),
      headers,
      body,
      timeout: 15000,
    });

    elements.httpResponseStatus.textContent = `${response.statusCode} ${response.statusMessage}`.trim();
    elements.httpResponseStatus.className = response.statusCode >= 200 && response.statusCode < 400
      ? "status-badge connected"
      : "status-badge disconnected";
    elements.httpResponseMeta.textContent = `${response.durationMs} ms`;
    elements.httpResponseHeaders.textContent = JSON.stringify(response.headers || {}, null, 2);
    elements.httpResponseBody.textContent = formatHttpResponseBody(response.body);

    const historyItem = {
      time: new Date().toISOString(),
      method,
      url: url.toString(),
      params,
      headers,
      body,
      statusCode: response.statusCode,
      statusMessage: response.statusMessage,
    };
    state.httpHistory = await window.mqttApi.saveHttpHistory([historyItem, ...state.httpHistory]);
    renderHttpHistory();
  } catch (error) {
    elements.httpResponseStatus.textContent = "请求失败";
    elements.httpResponseStatus.className = "status-badge disconnected";
    elements.httpResponseMeta.textContent = "";
    elements.httpResponseHeaders.textContent = "暂无响应头";
    elements.httpResponseBody.textContent = error.message || "HTTP 请求失败";
    showToast(error.message || "HTTP 请求失败", true);
  } finally {
    elements.httpSendButton.disabled = false;
  }
}

function formatHttpResponseBody(body) {
  const text = String(body ?? "");
  if (!text.trim()) {
    return "空响应";
  }
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function clearHttpResponse() {
  elements.httpResponseStatus.textContent = "未请求";
  elements.httpResponseStatus.className = "status-badge disconnected";
  elements.httpResponseMeta.textContent = "等待请求";
  elements.httpResponseHeaders.textContent = "暂无响应头";
  elements.httpResponseBody.textContent = "暂无响应体";
}

function normalizeGitSearchText(value) {
  return String(value || "").trim().toLowerCase();
}

function getFilteredGitCommandGroups(keyword) {
  return GIT_COMMAND_GROUPS
    .map((group) => ({
      ...group,
      commands: group.commands.filter((item) => gitItemMatches(item, keyword)),
    }))
    .filter((group) => group.commands.length);
}

function gitItemMatches(item, keyword) {
  if (!keyword) {
    return true;
  }

  return [
    item.command,
    item.useCase,
    item.explanation,
  ].some((text) => String(text || "").toLowerCase().includes(keyword));
}

function gitScenarioMatches(item, keyword) {
  if (!keyword) {
    return true;
  }

  const haystack = [
    item.title,
    item.useCase,
    item.explanation,
    ...(item.steps || []).flatMap((step) => [step.command, step.description]),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(keyword);
}

function renderPublishHistory() {
  if (state.publishTab !== "history") {
    return;
  }

  if (!state.publishHistory.length) {
    elements.publishHistoryList.innerHTML = '<div class="log-empty publish-history-empty">暂无历史发布消息</div>';
    elements.publishHistoryLoadMoreBar.hidden = true;
    return;
  }

  const filteredHistory = getFilteredPublishHistory();

  if (!filteredHistory.length) {
    elements.publishHistoryList.innerHTML = '<div class="log-empty publish-history-empty">暂无匹配历史命令</div>';
    elements.publishHistoryLoadMoreBar.hidden = true;
    return;
  }

  const visibleHistory = filteredHistory.slice(0, state.publishHistoryVisibleCount);
  const hasMoreHistory = state.publishHistoryVisibleCount < filteredHistory.length;

  elements.publishHistoryList.innerHTML = visibleHistory
    .map(({ item, originalIndex }) => {
      const timeText = new Date(item.time).toLocaleString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(item.topic);
      const messageTypeText = getMessageTypeName(item.messageType);
      const isFavorite = state.favorites.some(fav =>
        fav.source !== "network" && fav.source !== "websocket" &&
        fav.topic === item.topic && fav.message === item.message && fav.messageType === item.messageType
      );

      return `
        <article class="publish-history-item" style="--topic-color:${topicColor}">
          <div class="publish-history-actions">
            <button type="button" class="publish-history-favorite-button" data-history-index="${originalIndex}" title="${isFavorite ? '已在收藏中' : '加入收藏'}">
              ${isFavorite ? '★ 已收藏' : '☆ 收藏'}
            </button>
            <button type="button" class="publish-history-resend-button" data-history-index="${originalIndex}">再次发送</button>
            <button type="button" class="publish-history-edit-button" data-history-index="${originalIndex}">再次编辑</button>
          </div>
          <div class="publish-history-content">
            <div class="publish-history-meta">
              <span title="${escapeHtml(item.topic)}">${escapeHtml(item.topic)}</span>
              <span>${escapeHtml(messageTypeText)} · ${escapeHtml(timeText)}</span>
            </div>
            <pre class="log-message publish-history-message">${escapeHtml(item.message ?? "")}</pre>
          </div>
        </article>
      `;
    })
    .join("");

  elements.publishHistoryLoadMoreBar.hidden = !hasMoreHistory;
  elements.publishHistoryLoadMoreButton.textContent = hasMoreHistory
    ? `下拉加载更多（${Math.min(10, filteredHistory.length - state.publishHistoryVisibleCount)} 条）`
    : "已加载全部";
}

function getFilteredPublishHistory() {
  const historySearchMatcher = getPublishHistorySearchMatcher();

  return state.publishHistory
    .map((item, originalIndex) => ({ item, originalIndex }))
    .filter(({ item }) => {
      if (!historySearchMatcher) {
        return true;
      }

      const searchableText = [
        item.topic,
        item.message,
        getMessageTypeName(item.messageType),
      ]
        .map((value) => String(value ?? ""))
        .join("\n");

      return historySearchMatcher(searchableText);
    });
}

function getPublishHistorySearchMatcher() {
  const keyword = state.publishHistorySearch;

  if (!keyword) {
    return null;
  }

  try {
    const regex = new RegExp(keyword, "i");
    return (text) => regex.test(text);
  } catch {
    // 输入未闭合括号等无效正则时，回退到普通模糊搜索，避免搜索框一输入特殊字符就完全不可用。
    const lowerKeyword = keyword.toLowerCase();
    return (text) => text.toLowerCase().includes(lowerKeyword);
  }
}

// 日志滚动处理
const logScrollHandlers = [];

function setupLogScrollHandlers() {
  const scrollElements = [
    { element: elements.logList, autoScrollCheckbox: elements.mqttAutoScrollCheckbox },
    { element: elements.networkLogList, autoScrollCheckbox: elements.networkAutoScrollCheckbox },
    { element: elements.websocketLogList, autoScrollCheckbox: elements.websocketAutoScrollCheckbox },
  ];

  scrollElements.forEach(({ element, autoScrollCheckbox }) => {
    if (!element || !autoScrollCheckbox) return;

    let isUserScrolling = false;
    let userScrollTimeout = null;

    // 滚动事件监听，手工滚动时标记并短暂取消自动滚动
    element.addEventListener('scroll', () => {
      const { scrollTop, scrollHeight, clientHeight } = element;
      // 检测用户是否向下滑动（手工滚动）
      if (scrollHeight - scrollTop - clientHeight > 10) {
        isUserScrolling = true;
        if (autoScrollCheckbox.checked) {
          autoScrollCheckbox.checked = false;
        }
      } else {
        isUserScrolling = false;
      }

      // 清除之前的防抖定时器
      if (userScrollTimeout) clearTimeout(userScrollTimeout);
      
      userScrollTimeout = setTimeout(() => {
        // 用户停止滚动后，清除用户滚动标记
        isUserScrolling = false;
      }, 150);
    });

    logScrollHandlers.push({ element, autoScrollCheckbox, isUserScrolling, userScrollTimeout });
  });
}

function scrollToLatest(element, autoScrollCheckbox, isUserScrolling) {
  if (autoScrollCheckbox.checked && !isUserScrolling) {
    const scrollHeight = element.scrollHeight;
    const clientHeight = element.clientHeight;
    if (scrollHeight > clientHeight) {
      element.scrollTop = scrollHeight - clientHeight;
    }
  }
}

function renderLogs() {
  const filteredLogs = getFilteredLogs();
  elements.logCount.textContent = String(filteredLogs.length);

  if (!filteredLogs.length) {
    elements.logList.innerHTML = '<div class="log-empty">暂无匹配日志</div>';
    return;
  }

  elements.logList.innerHTML = filteredLogs
    .map((item) => {
      const originalIndex = state.logs.indexOf(item);
      const timeText = new Date(item.time).toLocaleTimeString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(item.topic);
      const itemClass = item.topic === "系统" ? "log-item system" : item.isSent ? "log-item sent" : "log-item";
      const direction = item.isSent ? "发送" : "接收";
      const clientId = item.clientId || "未知";
      const clientIp = item.clientIp || "未知";
      const logKey = getLogKey(item, originalIndex);
      const isFormatted = state.formattedLogKeys.has(logKey);
      const actionButtons = item.topic === "系统"
        ? ""
        : `
          <div class="log-action-buttons">
            <button type="button" class="log-edit-button" data-log-index="${originalIndex}">再次编辑</button>
            <button type="button" class="log-resend-button" data-log-index="${originalIndex}">再次发送</button>
            <button type="button" class="log-format-button" data-log-index="${originalIndex}">${isFormatted ? "显示文本" : "格式化"}</button>
          </div>
        `;
      const messageDisplay = isFormatted ? formatLogMessage(item.message) : {
        html: escapeHtml(item.message ?? ""),
        isJson: false,
      };

      return `
        <article class="${itemClass}" style="--topic-color:${topicColor}">
          <div class="log-meta">
            <span>[${timeText}] [${direction}] [${escapeHtml(item.topic)}]/[Client ID: ${escapeHtml(clientId)}] [IP: ${escapeHtml(clientIp)}]</span>
            <span>${escapeHtml(topicColor.toUpperCase())}</span>
          </div>
          <div class="log-body">
            <pre class="log-message${messageDisplay.isJson ? " json" : ""}">${messageDisplay.html}</pre>
            ${actionButtons}
          </div>
        </article>
      `;
    })
    .join("");

  // 手动滚动后处理
  if (!isUserScrolling && elements.mqttAutoScrollCheckbox.checked && filteredLogs.length > 0) {
    elements.logList.scrollTop = elements.logList.scrollHeight;
  }
}

function renderNetworkLogs() {
  elements.networkLogCount.textContent = String(state.networkLogs.length);

  if (!state.networkLogs.length) {
    elements.networkLogList.innerHTML = '<div class="log-empty">暂无 TCP/UDP 日志</div>';
    return;
  }

  elements.networkLogList.innerHTML = state.networkLogs
    .map((item, index) => {
      const timeText = new Date(item.time).toLocaleTimeString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(item.topic);
      const isStatusLog = item.topic === "TCP/UDP 系统" || item.topic === "TCP/UDP Ping";
      const itemClass = isStatusLog ? "log-item system" : item.isSent ? "log-item sent" : "log-item";
      const direction = isStatusLog ? "状态" : item.isSent ? "发送" : "接收";
      const endpoint = item.clientId || "未知端点";
      const clientIp = item.clientIp || "未知";
      const typeText = isStatusLog
        ? item.topic === "TCP/UDP Ping" ? "Ping" : "状态"
        : item.isSent ? getMessageTypeName(item.messageType) : "接收数据";
      const noteText = String(item.note || "").trim();
      const isEditingNote = state.editingNetworkLogNoteIndex === index;
      const noteEditor = isEditingNote ? `
            <div class="publish-favorites-note-editor network-log-note-editor">
              <textarea class="publish-favorites-note-input" data-network-log-index="${index}" rows="2" placeholder="输入备注，留空表示清除">${escapeHtml(item.note || "")}</textarea>
              <div class="publish-favorites-note-editor-actions">
                <button type="button" class="network-log-note-save-button publish-favorites-note-save-button" data-network-log-index="${index}">保存</button>
                <button type="button" class="network-log-note-clear-button publish-favorites-note-clear-button" data-network-log-index="${index}">清空</button>
                <button type="button" class="network-log-note-cancel-button publish-favorites-note-cancel-button">取消</button>
              </div>
            </div>
      ` : "";
      const actionButtons = `
          <div class="log-action-buttons">
            ${isStatusLog ? "" : `
              <button type="button" class="network-log-note-button publish-favorites-note-button" data-network-log-index="${index}">备注</button>
              <button type="button" class="network-log-favorite-button publish-history-favorite-button" data-network-log-index="${index}">${isNetworkFavorite(item) ? "★ 已收藏" : "☆ 收藏"}</button>
              <button type="button" class="network-log-edit-button log-edit-button" data-network-log-index="${index}">再次编辑</button>
              <button type="button" class="network-log-resend-button log-resend-button" data-network-log-index="${index}">再次发送</button>
            `}
          </div>
        `;

      return `
        <article class="${itemClass}" style="--topic-color:${topicColor}">
          <div class="log-meta">
            <span>[${timeText}] [${direction}] [${escapeHtml(item.topic)}] [端点: ${escapeHtml(endpoint)}] [IP: ${escapeHtml(clientIp)}]</span>
            <span>${escapeHtml(typeText)}</span>
          </div>
          <div class="log-body">
            ${noteText ? `<div class="network-log-note-text">备注：${escapeHtml(noteText)}</div>` : ""}
            ${noteEditor}
            <pre class="log-message">${escapeHtml(item.message ?? "")}</pre>
            ${actionButtons}
          </div>
        </article>
      `;
    })
    .join("");

  elements.networkLogList.scrollTop = 0;
}

function renderNetworkTabs() {
  elements.networkTabs.querySelectorAll("[data-network-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.networkTab === state.networkTab);
  });

  elements.networkHistoryPanel.classList.toggle("active", state.networkTab === "history");
  elements.networkFavoritesPanel.classList.toggle("active", state.networkTab === "favorites");

  if (state.networkTab === "favorites") {
    renderNetworkFavorites();
  }
}

function renderWebSocketState() {
  setStatusBadge(elements.websocketBadge, state.webSocketConnected, state.webSocketConnected ? "已连接" : "未连接");
  setStatusBadge(elements.websocketServerBadge, state.isWebSocketServerRunning, state.isWebSocketServerRunning ? "运行中" : "未启动");
  elements.websocketLocalIpInput.value = state.localIp;
  elements.websocketConnectButton.textContent = state.webSocketConnected ? "断开连接" : "连接";
  elements.websocketConnectButton.className = state.webSocketConnected ? "ghost-button" : "primary-button";
  elements.websocketServerToggleButton.textContent = state.isWebSocketServerRunning ? "停止服务端" : "启动服务端";
  elements.websocketServerToggleButton.className = state.isWebSocketServerRunning ? "ghost-button" : "secondary-button";
  elements.websocketStatusText.textContent = state.webSocketConnected
    ? `已连接：${getWebSocketClientUrl()}`
    : "WebSocket 未连接";
  elements.websocketServerStatusText.textContent = state.isWebSocketServerRunning
    ? `WebSocket 服务端已启动：ws://${state.localIp}:${elements.websocketServerPortInput.value || "8081"}，客户端 ${state.webSocketServerClients.length} 个`
    : "WebSocket 服务端未启动";
  renderWebSocketSendTargets();
}

function renderWebSocketSendTargets() {
  const isServerChannel = elements.websocketSendChannelSelect.value === "server";
  elements.websocketServerTargetField.hidden = !isServerChannel;

  if (!isServerChannel) {
    return;
  }

  const currentValue = elements.websocketServerTargetSelect.value;
  const options = ['<option value="">全部客户端</option>']
    .concat(state.webSocketServerClients.map((client) => {
      const label = `${client.remoteAddress || "未知"}:${client.remotePort || ""}${client.path ? ` ${client.path}` : ""}`;
      return `<option value="${escapeHtml(client.id)}">${escapeHtml(label)}</option>`;
    }));
  elements.websocketServerTargetSelect.innerHTML = options.join("");

  if ([...elements.websocketServerTargetSelect.options].some((option) => option.value === currentValue)) {
    elements.websocketServerTargetSelect.value = currentValue;
  }
}

function renderWebSocketLogs() {
  elements.websocketLogCount.textContent = String(state.websocketLogs.length);

  if (!state.websocketLogs.length) {
    elements.websocketLogList.innerHTML = '<div class="log-empty">暂无 WebSocket 日志</div>';
    return;
  }

  elements.websocketLogList.innerHTML = state.websocketLogs
    .map((item, index) => {
      const timeText = new Date(item.time).toLocaleTimeString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(item.topic);
      const isSystem = item.topic === "WebSocket 系统" || item.topic === "WebSocket 服务端系统";
      const itemClass = isSystem ? "log-item system" : item.isSent ? "log-item sent" : "log-item";
      const direction = isSystem ? "状态" : item.isSent ? "发送" : "接收";
      const endpoint = item.clientId || "未知地址";
      const clientIp = item.clientIp || "未知";
      const typeText = isSystem ? "状态" : item.isSent ? getMessageTypeName(item.messageType) : "接收数据";
      const noteText = String(item.note || "").trim();
      const isEditingNote = state.editingWebSocketLogNoteIndex === index;
      const noteEditor = isEditingNote ? `
            <div class="publish-favorites-note-editor network-log-note-editor">
              <textarea class="publish-favorites-note-input" data-websocket-log-index="${index}" rows="2" placeholder="输入备注，留空表示清除">${escapeHtml(item.note || "")}</textarea>
              <div class="publish-favorites-note-editor-actions">
                <button type="button" class="websocket-log-note-save-button publish-favorites-note-save-button" data-websocket-log-index="${index}">保存</button>
                <button type="button" class="websocket-log-note-clear-button publish-favorites-note-clear-button" data-websocket-log-index="${index}">清空</button>
                <button type="button" class="websocket-log-note-cancel-button publish-favorites-note-cancel-button">取消</button>
              </div>
            </div>
      ` : "";
      const actionButtons = `
          <div class="log-action-buttons">
            ${isSystem ? "" : `
              <button type="button" class="websocket-log-note-button publish-favorites-note-button" data-websocket-log-index="${index}">备注</button>
              <button type="button" class="websocket-log-favorite-button publish-history-favorite-button" data-websocket-log-index="${index}">${isWebSocketFavorite(item) ? "★ 已收藏" : "☆ 收藏"}</button>
              <button type="button" class="websocket-log-edit-button log-edit-button" data-websocket-log-index="${index}">再次编辑</button>
              <button type="button" class="websocket-log-resend-button log-resend-button" data-websocket-log-index="${index}">再次发送</button>
            `}
          </div>
        `;

      return `
        <article class="${itemClass}" style="--topic-color:${topicColor}">
          <div class="log-meta">
            <span>[${timeText}] [${direction}] [${escapeHtml(item.topic)}] [地址: ${escapeHtml(endpoint)}] [目标: ${escapeHtml(clientIp)}]</span>
            <span>${escapeHtml(typeText)}</span>
          </div>
          <div class="log-body">
            ${noteText ? `<div class="network-log-note-text">备注：${escapeHtml(noteText)}</div>` : ""}
            ${noteEditor}
            <pre class="log-message">${escapeHtml(item.message ?? "")}</pre>
            ${actionButtons}
          </div>
        </article>
      `;
    })
    .join("");

  elements.websocketLogList.scrollTop = 0;
}

function renderWebSocketTabs() {
  elements.websocketTabs.querySelectorAll("[data-websocket-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.websocketTab === state.websocketTab);
  });

  elements.websocketHistoryPanel.classList.toggle("active", state.websocketTab === "history");
  elements.websocketFavoritesPanel.classList.toggle("active", state.websocketTab === "favorites");

  if (state.websocketTab === "favorites") {
    renderWebSocketFavorites();
  }
}

function renderWebSocketFavorites() {
  const hasFavorites = state.favorites.some(isWebSocketFavoriteItem);
  if (!hasFavorites) {
    state.editingWebSocketFavoriteNoteIndex = null;
    elements.websocketFavoritesList.innerHTML = '<div class="log-empty publish-favorites-empty">暂无 WebSocket 收藏<br><span class="muted-text">在 WebSocket 日志中点击“收藏”，或使用“收藏当前内容”。</span></div>';
    return;
  }

  const filteredFavorites = getFilteredWebSocketFavorites();
  if (!filteredFavorites.length) {
    state.editingWebSocketFavoriteNoteIndex = null;
    elements.websocketFavoritesList.innerHTML = '<div class="log-empty publish-favorites-empty">暂无匹配收藏</div>';
    return;
  }

  elements.websocketFavoritesList.innerHTML = filteredFavorites
    .map(({ favorite, originalIndex }) => {
      const timeText = new Date(favorite.time || favorite.createdAt || Date.now()).toLocaleString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(favorite.topic || "WebSocket");
      const noteText = String(favorite.note || "").trim();
      const endpoint = favorite.clientId || favorite.url || "未记录地址";
      const titleText = noteText
        ? `${escapeHtml(noteText)} · ${escapeHtml(endpoint)}`
        : `${escapeHtml(endpoint)}`;
      const isEditingNote = state.editingWebSocketFavoriteNoteIndex === originalIndex;
      const noteEditor = isEditingNote ? `
            <div class="publish-favorites-note-editor">
              <textarea class="publish-favorites-note-input" data-websocket-favorite-index="${originalIndex}" rows="2" placeholder="输入备注，留空表示清除">${escapeHtml(favorite.note || "")}</textarea>
              <div class="publish-favorites-note-editor-actions">
                <button type="button" class="websocket-favorites-note-save-button publish-favorites-note-save-button" data-websocket-favorite-index="${originalIndex}">保存</button>
                <button type="button" class="websocket-favorites-note-clear-button publish-favorites-note-clear-button" data-websocket-favorite-index="${originalIndex}">清空</button>
                <button type="button" class="websocket-favorites-note-cancel-button publish-favorites-note-cancel-button">取消</button>
              </div>
            </div>
      ` : "";

      return `
        <article class="publish-favorites-item" style="--topic-color:${topicColor}" data-websocket-favorite-index="${originalIndex}">
          <div class="publish-favorites-drag-handle" aria-hidden="true">WS</div>
          <div class="publish-favorites-content">
            <div class="publish-favorites-header">
              <div class="publish-favorites-meta">
                <span title="${escapeHtml([noteText, endpoint].filter(Boolean).join(" · "))}" class="publish-favorites-topic">${titleText}</span>
                <span class="publish-favorites-type">${escapeHtml(getWebSocketDirectionText(favorite))} · ${escapeHtml(getMessageTypeName(favorite.messageType))} · ${escapeHtml(timeText)}</span>
              </div>
              <div class="publish-favorites-actions">
                <button type="button" class="websocket-favorites-note-button publish-favorites-note-button" data-websocket-favorite-index="${originalIndex}" title="编辑备注">备注</button>
                <button type="button" class="websocket-favorites-edit-button publish-favorites-edit-button" data-websocket-favorite-index="${originalIndex}">再次编辑</button>
                <button type="button" class="websocket-favorites-resend-button publish-favorites-resend-button" data-websocket-favorite-index="${originalIndex}">再次发送</button>
                <button type="button" class="websocket-favorites-delete-button publish-favorites-delete-button" data-websocket-favorite-index="${originalIndex}">删除</button>
              </div>
            </div>
            ${noteEditor}
            <pre class="publish-favorites-message">${escapeHtml(favorite.message ?? "")}</pre>
          </div>
        </article>
      `;
    })
    .join("");
}

function getFilteredWebSocketFavorites() {
  const keyword = state.websocketFavoritesSearch.toLowerCase();

  return state.favorites
    .map((favorite, originalIndex) => ({ favorite, originalIndex }))
    .filter(({ favorite }) => isWebSocketFavoriteItem(favorite))
    .filter(({ favorite }) => {
      if (!keyword) {
        return true;
      }

      const searchableText = [
        favorite.note,
        favorite.topic,
        favorite.clientId,
        favorite.clientIp,
        favorite.message,
        getMessageTypeName(favorite.messageType),
        getWebSocketDirectionText(favorite),
        formatDateTime(favorite.time || favorite.createdAt),
      ]
        .map((value) => String(value ?? "").toLowerCase())
        .join("\n");

      return searchableText.includes(keyword);
    });
}

function renderNetworkFavorites() {
  const hasNetworkFavorites = state.favorites.some(isNetworkFavoriteItem);
  if (!hasNetworkFavorites) {
    state.editingNetworkFavoriteNoteIndex = null;
    elements.networkFavoritesList.innerHTML = '<div class="log-empty publish-favorites-empty">暂无 TCP/UDP 收藏<br><span class="muted-text">在 TCP/UDP 历史日志中点击“收藏”添加。</span></div>';
    return;
  }

  const filteredFavorites = getFilteredNetworkFavorites();
  if (!filteredFavorites.length) {
    state.editingNetworkFavoriteNoteIndex = null;
    elements.networkFavoritesList.innerHTML = '<div class="log-empty publish-favorites-empty">暂无匹配收藏</div>';
    return;
  }

  elements.networkFavoritesList.innerHTML = filteredFavorites
    .map(({ favorite, originalIndex }) => {
      const timeText = new Date(favorite.time || favorite.createdAt || Date.now()).toLocaleString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(favorite.topic);
      const noteText = String(favorite.note || "").trim();
      const endpoint = favorite.clientId || "默认目标";
      const directionText = getNetworkDirectionText(favorite);
      const titleText = noteText
        ? `${escapeHtml(noteText)} · ${escapeHtml(favorite.topic)}`
        : `${escapeHtml(favorite.topic)} · ${escapeHtml(endpoint)}`;
      const isEditingNote = state.editingNetworkFavoriteNoteIndex === originalIndex;
      const noteEditor = isEditingNote ? `
            <div class="publish-favorites-note-editor">
              <textarea class="publish-favorites-note-input" data-network-favorite-index="${originalIndex}" rows="2" placeholder="输入备注，留空表示清除">${escapeHtml(favorite.note || "")}</textarea>
              <div class="publish-favorites-note-editor-actions">
                <button type="button" class="network-favorites-note-save-button publish-favorites-note-save-button" data-network-favorite-index="${originalIndex}">保存</button>
                <button type="button" class="network-favorites-note-clear-button publish-favorites-note-clear-button" data-network-favorite-index="${originalIndex}">清空</button>
                <button type="button" class="network-favorites-note-cancel-button publish-favorites-note-cancel-button">取消</button>
              </div>
            </div>
      ` : "";

      return `
        <article class="publish-favorites-item" style="--topic-color:${topicColor}" data-network-favorite-index="${originalIndex}">
          <div class="publish-favorites-drag-handle" aria-hidden="true">NU</div>
          <div class="publish-favorites-content">
            <div class="publish-favorites-header">
              <div class="publish-favorites-meta">
                <span title="${escapeHtml([noteText, favorite.topic, endpoint].filter(Boolean).join(" · "))}" class="publish-favorites-topic">${titleText}</span>
                <span class="publish-favorites-type">${escapeHtml(directionText)} · ${escapeHtml(getMessageTypeName(favorite.messageType))} · ${escapeHtml(endpoint)} · ${escapeHtml(timeText)}</span>
              </div>
              <div class="publish-favorites-actions">
                <button type="button" class="network-favorites-note-button publish-favorites-note-button" data-network-favorite-index="${originalIndex}" title="编辑备注">备注</button>
                <button type="button" class="network-favorites-edit-button publish-favorites-edit-button" data-network-favorite-index="${originalIndex}">再次编辑</button>
                <button type="button" class="network-favorites-resend-button publish-favorites-resend-button" data-network-favorite-index="${originalIndex}">再次发送</button>
                <button type="button" class="network-favorites-delete-button publish-favorites-delete-button" data-network-favorite-index="${originalIndex}">删除</button>
              </div>
            </div>
            ${noteEditor}
            <pre class="publish-favorites-message">${escapeHtml(favorite.message ?? "")}</pre>
          </div>
        </article>
      `;
    })
    .join("");
}

function getFilteredNetworkFavorites() {
  const keyword = state.networkFavoritesSearch.toLowerCase();

  return state.favorites
    .map((favorite, originalIndex) => ({ favorite, originalIndex }))
    .filter(({ favorite }) => isNetworkFavoriteItem(favorite))
    .filter(({ favorite }) => {
      if (!keyword) {
        return true;
      }

      const searchableText = [
        favorite.note,
        favorite.topic,
        favorite.clientId,
        favorite.clientIp,
        getNetworkDirectionText(favorite),
        favorite.message,
        getMessageTypeName(favorite.messageType),
        formatDateTime(favorite.time || favorite.createdAt),
      ]
        .map((value) => String(value ?? "").toLowerCase())
        .join("\n");

      return searchableText.includes(keyword);
    });
}

function renderLogPauseButton() {
  elements.pauseLogsButton.textContent = state.isLogPaused ? "接收" : "暂停";
  elements.pauseLogsButton.classList.toggle("paused", state.isLogPaused);
  elements.pauseLogsButton.setAttribute("aria-pressed", String(state.isLogPaused));
}

function handleLogPauseToggle() {
  state.isLogPaused = !state.isLogPaused;

  if (!state.isLogPaused && state.pendingLogs.length) {
    // pendingLogs 按接收时间从旧到新保存；恢复时反转后插到顶部，保持日志列表“最新在最上面”。
    state.logs.unshift(...state.pendingLogs.reverse());
    state.pendingLogs = [];
    renderLogs();
  }

  renderLogPauseButton();
}

function getFilteredLogs() {
  const patterns = state.filterRegex
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
  const validPatterns = [];
  let hasInvalidPattern = false;

  patterns.forEach((pattern) => {
    try {
      validPatterns.push(new RegExp(pattern));
    } catch {
      hasInvalidPattern = true;
    }
  });

  if (!patterns.length) {
    elements.filterHint.textContent = "留空时显示全部消息。";
  } else {
    elements.filterHint.textContent = hasInvalidPattern
      ? "正则里存在无效表达式，已自动忽略。"
      : `当前启用 ${validPatterns.length} 条正则过滤。`;
  }

  return state.logs.filter((item) => {
    if (state.filterTopic !== "全部" && item.topic !== state.filterTopic) {
      return false;
    }

    if (!validPatterns.length) {
      return true;
    }

    return validPatterns.some((regex) => regex.test(item.message) || regex.test(item.topic));
  });
}

async function handleLogListClick(event) {
  const formatButton = event.target.closest(".log-format-button");
  if (formatButton) {
    toggleLogFormat(Number(formatButton.dataset.logIndex));
    return;
  }

  const editButton = event.target.closest(".log-edit-button");
  if (editButton) {
    editLogItemByIndex(Number(editButton.dataset.logIndex));
    return;
  }

  const button = event.target.closest(".log-resend-button");
  if (!button) {
    return;
  }

  await resendLogItemByIndex(Number(button.dataset.logIndex), button);
}

async function handleNetworkLogListClick(event) {
  const saveNoteButton = event.target.closest(".network-log-note-save-button");
  if (saveNoteButton) {
    await saveNetworkLogNoteByIndex(Number(saveNoteButton.dataset.networkLogIndex));
    return;
  }

  const clearNoteButton = event.target.closest(".network-log-note-clear-button");
  if (clearNoteButton) {
    await saveNetworkLogNoteByIndex(Number(clearNoteButton.dataset.networkLogIndex), "");
    return;
  }

  const cancelNoteButton = event.target.closest(".network-log-note-cancel-button");
  if (cancelNoteButton) {
    cancelNetworkLogNoteEdit();
    return;
  }

  const noteButton = event.target.closest(".network-log-note-button");
  if (noteButton) {
    editNetworkLogNoteByIndex(Number(noteButton.dataset.networkLogIndex));
    return;
  }

  const favoriteButton = event.target.closest(".network-log-favorite-button");
  if (favoriteButton) {
    toggleNetworkFavoriteByIndex(Number(favoriteButton.dataset.networkLogIndex));
    return;
  }

  const editButton = event.target.closest(".network-log-edit-button");
  if (editButton) {
    editNetworkLogItemByIndex(Number(editButton.dataset.networkLogIndex));
    return;
  }

  const resendButton = event.target.closest(".network-log-resend-button");
  if (!resendButton) {
    return;
  }

  await resendNetworkLogItemByIndex(Number(resendButton.dataset.networkLogIndex), resendButton);
}

async function handleNetworkLogListKeydown(event) {
  const noteInput = event.target.closest(".publish-favorites-note-input[data-network-log-index]");
  if (!noteInput) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    cancelNetworkLogNoteEdit();
    return;
  }

  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    await saveNetworkLogNoteByIndex(Number(noteInput.dataset.networkLogIndex));
  }
}

async function handleNetworkFavoritesClick(event) {
  const saveNoteButton = event.target.closest(".network-favorites-note-save-button");
  if (saveNoteButton) {
    await saveNetworkFavoriteNoteByIndex(Number(saveNoteButton.dataset.networkFavoriteIndex));
    return;
  }

  const clearNoteButton = event.target.closest(".network-favorites-note-clear-button");
  if (clearNoteButton) {
    await saveNetworkFavoriteNoteByIndex(Number(clearNoteButton.dataset.networkFavoriteIndex), "");
    return;
  }

  const cancelNoteButton = event.target.closest(".network-favorites-note-cancel-button");
  if (cancelNoteButton) {
    cancelNetworkFavoriteNoteEdit();
    return;
  }

  const noteButton = event.target.closest(".network-favorites-note-button");
  if (noteButton) {
    editNetworkFavoriteNoteByIndex(Number(noteButton.dataset.networkFavoriteIndex));
    return;
  }

  const editButton = event.target.closest(".network-favorites-edit-button");
  if (editButton) {
    editNetworkFavoriteByIndex(Number(editButton.dataset.networkFavoriteIndex));
    return;
  }

  const resendButton = event.target.closest(".network-favorites-resend-button");
  if (resendButton) {
    await resendNetworkFavoriteByIndex(Number(resendButton.dataset.networkFavoriteIndex), resendButton);
    return;
  }

  const deleteButton = event.target.closest(".network-favorites-delete-button");
  if (deleteButton) {
    deleteNetworkFavoriteByIndex(Number(deleteButton.dataset.networkFavoriteIndex));
  }
}

async function handleNetworkFavoritesKeydown(event) {
  const noteInput = event.target.closest(".publish-favorites-note-input[data-network-favorite-index]");
  if (!noteInput) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    cancelNetworkFavoriteNoteEdit();
    return;
  }

  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    await saveNetworkFavoriteNoteByIndex(Number(noteInput.dataset.networkFavoriteIndex));
  }
}

async function handleWebSocketLogListClick(event) {
  const saveNoteButton = event.target.closest(".websocket-log-note-save-button");
  if (saveNoteButton) {
    await saveWebSocketLogNoteByIndex(Number(saveNoteButton.dataset.websocketLogIndex));
    return;
  }

  const clearNoteButton = event.target.closest(".websocket-log-note-clear-button");
  if (clearNoteButton) {
    await saveWebSocketLogNoteByIndex(Number(clearNoteButton.dataset.websocketLogIndex), "");
    return;
  }

  const cancelNoteButton = event.target.closest(".websocket-log-note-cancel-button");
  if (cancelNoteButton) {
    cancelWebSocketLogNoteEdit();
    return;
  }

  const noteButton = event.target.closest(".websocket-log-note-button");
  if (noteButton) {
    editWebSocketLogNoteByIndex(Number(noteButton.dataset.websocketLogIndex));
    return;
  }

  const favoriteButton = event.target.closest(".websocket-log-favorite-button");
  if (favoriteButton) {
    toggleWebSocketFavoriteByIndex(Number(favoriteButton.dataset.websocketLogIndex));
    return;
  }

  const editButton = event.target.closest(".websocket-log-edit-button");
  if (editButton) {
    editWebSocketLogItemByIndex(Number(editButton.dataset.websocketLogIndex));
    return;
  }

  const resendButton = event.target.closest(".websocket-log-resend-button");
  if (!resendButton) {
    return;
  }

  await resendWebSocketLogItemByIndex(Number(resendButton.dataset.websocketLogIndex), resendButton);
}

async function handleWebSocketLogListKeydown(event) {
  const noteInput = event.target.closest(".publish-favorites-note-input[data-websocket-log-index]");
  if (!noteInput) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    cancelWebSocketLogNoteEdit();
    return;
  }

  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    await saveWebSocketLogNoteByIndex(Number(noteInput.dataset.websocketLogIndex));
  }
}

async function handleWebSocketFavoritesClick(event) {
  const saveNoteButton = event.target.closest(".websocket-favorites-note-save-button");
  if (saveNoteButton) {
    await saveWebSocketFavoriteNoteByIndex(Number(saveNoteButton.dataset.websocketFavoriteIndex));
    return;
  }

  const clearNoteButton = event.target.closest(".websocket-favorites-note-clear-button");
  if (clearNoteButton) {
    await saveWebSocketFavoriteNoteByIndex(Number(clearNoteButton.dataset.websocketFavoriteIndex), "");
    return;
  }

  const cancelNoteButton = event.target.closest(".websocket-favorites-note-cancel-button");
  if (cancelNoteButton) {
    cancelWebSocketFavoriteNoteEdit();
    return;
  }

  const noteButton = event.target.closest(".websocket-favorites-note-button");
  if (noteButton) {
    editWebSocketFavoriteNoteByIndex(Number(noteButton.dataset.websocketFavoriteIndex));
    return;
  }

  const editButton = event.target.closest(".websocket-favorites-edit-button");
  if (editButton) {
    editWebSocketFavoriteByIndex(Number(editButton.dataset.websocketFavoriteIndex));
    return;
  }

  const resendButton = event.target.closest(".websocket-favorites-resend-button");
  if (resendButton) {
    await resendWebSocketFavoriteByIndex(Number(resendButton.dataset.websocketFavoriteIndex), resendButton);
    return;
  }

  const deleteButton = event.target.closest(".websocket-favorites-delete-button");
  if (deleteButton) {
    deleteWebSocketFavoriteByIndex(Number(deleteButton.dataset.websocketFavoriteIndex));
  }
}

async function handleWebSocketFavoritesKeydown(event) {
  const noteInput = event.target.closest(".publish-favorites-note-input[data-websocket-favorite-index]");
  if (!noteInput) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    cancelWebSocketFavoriteNoteEdit();
    return;
  }

  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    await saveWebSocketFavoriteNoteByIndex(Number(noteInput.dataset.websocketFavoriteIndex));
  }
}

function toggleLogFormat(logIndex) {
  const logItem = state.logs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  const logKey = getLogKey(logItem, logIndex);
  if (state.formattedLogKeys.has(logKey)) {
    state.formattedLogKeys.delete(logKey);
    renderLogs();
    return;
  }

  if (!canFormatAsJson(logItem.message)) {
    showToast("当前消息不是有效 JSON，无法格式化", true);
    return;
  }

  state.formattedLogKeys.add(logKey);
  renderLogs();
}

async function handlePublishHistoryClick(event) {
  const favoriteButton = event.target.closest(".publish-history-favorite-button");
  if (favoriteButton) {
    toggleFavoriteByIndex(Number(favoriteButton.dataset.historyIndex));
    return;
  }

  const editButton = event.target.closest(".publish-history-edit-button");
  if (editButton) {
    editPublishHistoryByIndex(Number(editButton.dataset.historyIndex));
    return;
  }

  const resendButton = event.target.closest(".publish-history-resend-button");
  if (!resendButton) {
    return;
  }

  await resendPublishHistoryByIndex(Number(resendButton.dataset.historyIndex), resendButton);
}

function toggleFavoriteByIndex(historyIndex) {
  const historyItem = state.publishHistory[historyIndex];
  if (!historyItem) {
    showToast("历史发布已变化，请重新选择消息", true);
    return;
  }

  const existingIndex = state.favorites.findIndex(fav =>
    fav.source !== "network" && fav.source !== "websocket" &&
    fav.topic === historyItem.topic && fav.message === historyItem.message && fav.messageType === historyItem.messageType
  );

  if (existingIndex >= 0) {
    // 取消收藏
    state.favorites.splice(existingIndex, 1);
    showToast("已取消收藏");
  } else {
    // 添加收藏
    state.favorites.push({
      ...historyItem,
      note: "", // 备注
      createdAt: Date.now(),
    });
    showToast("已加入收藏");
  }

  saveFavorites();
  renderPublishHistory();
  if (state.publishTab === "favorites") {
    renderPublishFavorites();
  }
}

async function handlePublishFavoritesClick(event) {
  const saveNoteButton = event.target.closest(".publish-favorites-note-save-button");
  if (saveNoteButton) {
    await saveFavoriteNoteByIndex(Number(saveNoteButton.dataset.favoriteIndex));
    return;
  }

  const clearNoteButton = event.target.closest(".publish-favorites-note-clear-button");
  if (clearNoteButton) {
    await saveFavoriteNoteByIndex(Number(clearNoteButton.dataset.favoriteIndex), "");
    return;
  }

  const cancelNoteButton = event.target.closest(".publish-favorites-note-cancel-button");
  if (cancelNoteButton) {
    cancelFavoriteNoteEdit();
    return;
  }

  const resendButton = event.target.closest(".publish-favorites-resend-button");
  if (resendButton) {
    await resendFavoriteByIndex(Number(resendButton.dataset.favoriteIndex), resendButton);
    return;
  }

  const editButton = event.target.closest(".publish-favorites-edit-button");
  if (editButton) {
    editFavoriteByIndex(Number(editButton.dataset.favoriteIndex));
    return;
  }

  const deleteButton = event.target.closest(".publish-favorites-delete-button");
  if (deleteButton) {
    deleteFavoriteByIndex(Number(deleteButton.dataset.favoriteIndex));
    return;
  }

  const noteButton = event.target.closest(".publish-favorites-note-button");
  if (noteButton) {
    editFavoriteNoteByIndex(Number(noteButton.dataset.favoriteIndex));
    return;
  }

  const dragHandle = event.target.closest(".publish-favorites-drag-handle");
  if (dragHandle) {
    // 拖动排序由 drag-drop 逻辑处理
    return;
  }
}

async function handlePublishFavoritesKeydown(event) {
  const noteInput = event.target.closest(".publish-favorites-note-input");
  if (!noteInput) {
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    cancelFavoriteNoteEdit();
    return;
  }

  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    await saveFavoriteNoteByIndex(Number(noteInput.dataset.favoriteIndex));
  }
}

function renderPublishFavorites() {
  const filteredFavorites = getFilteredPublishFavorites();

  if (!state.favorites.some((favorite) => favorite.source !== "network" && favorite.source !== "websocket")) {
    state.editingFavoriteNoteIndex = null;
    elements.publishFavoritesList.innerHTML = '<div class="log-empty publish-favorites-empty">暂无收藏消息<br><span class="muted-text">在历史发布中点击"收藏"按钮添加收藏</span></div>';
    return;
  }

  if (!filteredFavorites.length) {
    state.editingFavoriteNoteIndex = null;
    elements.publishFavoritesList.innerHTML = '<div class="log-empty publish-favorites-empty">暂无匹配备注</div>';
    return;
  }

  elements.publishFavoritesList.innerHTML = filteredFavorites
    .map(({ favorite, originalIndex }) => {
      const timeText = new Date(favorite.time).toLocaleString("zh-CN", {
        hour12: false,
      });
      const topicColor = getTopicColor(favorite.topic);
      const messageTypeText = getMessageTypeName(favorite.messageType);
      const noteText = String(favorite.note || "").trim();
      const topicText = escapeHtml(favorite.topic);
      const titleText = noteText
        ? `${escapeHtml(noteText)} · ${topicText}`
        : topicText;
      const isEditingNote = state.editingFavoriteNoteIndex === originalIndex;
      const noteEditor = isEditingNote ? `
            <div class="publish-favorites-note-editor">
              <textarea class="publish-favorites-note-input" data-favorite-index="${originalIndex}" rows="2" placeholder="输入备注，留空表示清除">${escapeHtml(favorite.note || "")}</textarea>
              <div class="publish-favorites-note-editor-actions">
                <button type="button" class="publish-favorites-note-save-button" data-favorite-index="${originalIndex}">保存</button>
                <button type="button" class="publish-favorites-note-clear-button" data-favorite-index="${originalIndex}">清空</button>
                <button type="button" class="publish-favorites-note-cancel-button" data-favorite-index="${originalIndex}">取消</button>
              </div>
            </div>
      ` : "";

      return `
        <article class="publish-favorites-item" style="--topic-color:${topicColor}" data-favorite-index="${originalIndex}" draggable="true">
          <div class="publish-favorites-drag-handle" title="拖动排序">⋮⋮</div>
          <div class="publish-favorites-content">
            <div class="publish-favorites-header">
              <div class="publish-favorites-meta">
                <span title="${escapeHtml([noteText, favorite.topic].filter(Boolean).join(" · "))}" class="publish-favorites-topic">${titleText}</span>
                <span class="publish-favorites-type">${escapeHtml(messageTypeText)} · ${escapeHtml(timeText)}</span>
              </div>
              <div class="publish-favorites-actions">
                <button type="button" class="publish-favorites-note-button" data-favorite-index="${originalIndex}" title="编辑备注">📝 备注</button>
                <button type="button" class="publish-favorites-edit-button" data-favorite-index="${originalIndex}">再次编辑</button>
                <button type="button" class="publish-favorites-resend-button" data-favorite-index="${originalIndex}">再次发送</button>
                <button type="button" class="publish-favorites-delete-button" data-favorite-index="${originalIndex}">删除</button>
              </div>
            </div>
            ${noteEditor}
            <pre class="publish-favorites-message">${escapeHtml(favorite.message ?? "")}</pre>
          </div>
        </article>
      `;
    })
    .join("");

  // 绑定拖动排序事件
  bindFavoriteDragEvents();
}

function getFilteredPublishFavorites() {
  const keyword = state.publishFavoritesSearch.toLowerCase();

  return state.favorites
    .map((favorite, originalIndex) => ({ favorite, originalIndex }))
    .filter(({ favorite }) => favorite.source !== "network" && favorite.source !== "websocket")
    .filter(({ favorite }) => {
      if (!keyword) {
        return true;
      }

      // 备注页明确要求“模糊搜索”，这里不按正则解析，避免特殊字符影响普通搜索体验。
      const searchableText = [
        favorite.note,
        favorite.topic,
        favorite.message,
        getMessageTypeName(favorite.messageType),
        formatDateTime(favorite.time),
      ]
        .map((value) => String(value ?? "").toLowerCase())
        .join("\n");

      return searchableText.includes(keyword);
    });
}

function bindFavoriteDragEvents() {
  const items = elements.publishFavoritesList.querySelectorAll(".publish-favorites-item");
  let draggedItem = null;

  items.forEach((item) => {
    item.addEventListener("dragstart", (e) => {
      draggedItem = item;
      item.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });

    item.addEventListener("dragend", () => {
      item.classList.remove("dragging");
      draggedItem = null;
    });

    item.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (draggedItem && draggedItem !== item) {
        const rect = item.getBoundingClientRect();
        const midpoint = rect.top + rect.height / 2;
        if (e.clientY < midpoint) {
          item.parentNode.insertBefore(draggedItem, item);
        } else {
          item.parentNode.insertBefore(draggedItem, item.nextSibling);
        }
      }
    });

    item.addEventListener("drop", (e) => {
      e.preventDefault();
      if (draggedItem && draggedItem !== item) {
        const fromIndex = Number(draggedItem.dataset.favoriteIndex);
        const toIndex = Number(item.dataset.favoriteIndex);

        // 重新排序收藏夹数组
        const [movedItem] = state.favorites.splice(fromIndex, 1);
        state.favorites.splice(toIndex, 0, movedItem);

        saveFavorites();
        renderPublishFavorites();
      }
    });
  });
}

function deleteFavoriteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!favoriteItem) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  state.favorites.splice(favoriteIndex, 1);
  saveFavorites();
  renderPublishFavorites();
  showToast("已删除收藏");
}

function editFavoriteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!favoriteItem) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  editPublishItem(favoriteItem);
}

async function resendFavoriteByIndex(favoriteIndex, button) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!favoriteItem) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  try {
    button.disabled = true;
    await window.mqttApi.publish({
      topic: favoriteItem.topic,
      messageType: Number(favoriteItem.messageType) || 0,
      message: favoriteItem.message,
    });
    showToast("消息已再次发送");
  } catch (error) {
    showToast(error.message || "再次发送失败", true);
  } finally {
    button.disabled = false;
  }
}

function editFavoriteNoteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!favoriteItem) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  state.editingFavoriteNoteIndex = favoriteIndex;
  renderPublishFavorites();
  focusFavoriteNoteInput(favoriteIndex);
}

async function saveFavoriteNoteByIndex(favoriteIndex, forcedNote) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!favoriteItem) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  const noteInput = elements.publishFavoritesList.querySelector(
    `.publish-favorites-note-input[data-favorite-index="${favoriteIndex}"]`
  );
  const nextNote = forcedNote ?? noteInput?.value ?? "";

  favoriteItem.note = nextNote.trim();
  state.editingFavoriteNoteIndex = null;
  await saveFavorites();
  renderPublishFavorites();
  showToast(favoriteItem.note ? "备注已更新" : "备注已清空");
}

function cancelFavoriteNoteEdit() {
  state.editingFavoriteNoteIndex = null;
  renderPublishFavorites();
}

function focusFavoriteNoteInput(favoriteIndex) {
  requestAnimationFrame(() => {
    const noteInput = elements.publishFavoritesList.querySelector(
      `.publish-favorites-note-input[data-favorite-index="${favoriteIndex}"]`
    );
    if (!noteInput) {
      return;
    }

    // 原来依赖 prompt，部分 Electron 场景下可能看不到输入框；这里渲染真实控件并主动聚焦。
    noteInput.focus();
    noteInput.select();
  });
}

async function saveFavorites() {
  try {
    await window.mqttApi.saveFavorites(state.favorites);
  } catch (error) {
    showToast("保存收藏失败", true);
  }
}

function handlePublishHistoryLoadMore() {
  const filteredHistoryCount = getFilteredPublishHistory().length;
  state.publishHistoryVisibleCount = Math.min(
    state.publishHistoryVisibleCount + 10,
    filteredHistoryCount
  );
  renderPublishHistory();
  elements.publishHistoryList.scrollTop = elements.publishHistoryList.scrollHeight;
}

async function resendLogItemByIndex(logIndex, button) {
  const logItem = state.logs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  await resendPublishItem(logItem, button);
}

function editLogItemByIndex(logIndex) {
  const logItem = state.logs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  editPublishItem(logItem);
}

async function resendNetworkLogItemByIndex(logIndex, button) {
  const logItem = state.networkLogs[logIndex];
  if (!logItem || logItem.topic === "TCP/UDP 系统") {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  try {
    button.disabled = true;
    await sendNetworkLogItem(logItem);
    showToast("TCP/UDP 内容已再次发送");
  } catch (error) {
    showToast(error.message || "TCP/UDP 再次发送失败", true);
  } finally {
    button.disabled = false;
  }
}

function editNetworkLogItemByIndex(logIndex) {
  const logItem = state.networkLogs[logIndex];
  if (!logItem || logItem.topic === "TCP/UDP 系统") {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  fillNetworkSendFormFromLog(logItem);
  showToast("已填入 TCP/UDP 发送区域");
}

function editNetworkLogNoteByIndex(logIndex) {
  const logItem = state.networkLogs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择", true);
    return;
  }

  state.editingNetworkLogNoteIndex = logIndex;
  renderNetworkLogs();
  focusNetworkLogNoteInput(logIndex);
}

async function saveNetworkLogNoteByIndex(logIndex, forcedNote) {
  const logItem = state.networkLogs[logIndex];
  if (!logItem) {
    showToast("日志已变化，请重新选择", true);
    return;
  }

  const noteInput = elements.networkLogList.querySelector(
    `.publish-favorites-note-input[data-network-log-index="${logIndex}"]`
  );
  const nextNote = forcedNote ?? noteInput?.value ?? "";

  logItem.note = nextNote.trim();
  state.editingNetworkLogNoteIndex = null;

  // 如果这条发送日志已经收藏，同步备注到收藏项，避免历史日志和收藏列表备注不一致。
  const favoriteItem = state.favorites.find((favorite) => isSameNetworkFavorite(favorite, logItem));
  if (favoriteItem) {
    favoriteItem.note = logItem.note;
    await saveFavorites();
    if (state.networkTab === "favorites") {
      renderNetworkFavorites();
    }
  }

  renderNetworkLogs();
  showToast(logItem.note ? "备注已更新" : "备注已清空");
}

function cancelNetworkLogNoteEdit() {
  state.editingNetworkLogNoteIndex = null;
  renderNetworkLogs();
}

function focusNetworkLogNoteInput(logIndex) {
  requestAnimationFrame(() => {
    const noteInput = elements.networkLogList.querySelector(
      `.publish-favorites-note-input[data-network-log-index="${logIndex}"]`
    );
    if (!noteInput) {
      return;
    }

    noteInput.focus();
    noteInput.select();
  });
}

function toggleNetworkFavoriteByIndex(logIndex) {
  const logItem = state.networkLogs[logIndex];
  if (!logItem || logItem.topic === "TCP/UDP 系统") {
    showToast("当前日志不支持收藏", true);
    return;
  }

  const existingIndex = state.favorites.findIndex((favorite) => isSameNetworkFavorite(favorite, logItem));
  if (existingIndex >= 0) {
    state.favorites.splice(existingIndex, 1);
    state.editingNetworkFavoriteNoteIndex = null;
    showToast("已取消收藏");
  } else {
    const favoriteItem = createNetworkFavoriteItem(logItem);
    state.favorites.push(favoriteItem);
    state.networkTab = "favorites";
    state.editingNetworkFavoriteNoteIndex = state.favorites.length - 1;
    showToast("已加入 TCP/UDP 收藏，可直接填写备注");
  }

  saveFavorites();
  renderNetworkLogs();
  renderNetworkTabs();
  if (state.editingNetworkFavoriteNoteIndex !== null) {
    focusNetworkFavoriteNoteInput(state.editingNetworkFavoriteNoteIndex);
  }
}

function deleteNetworkFavoriteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isNetworkFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  state.favorites.splice(favoriteIndex, 1);
  state.editingNetworkFavoriteNoteIndex = null;
  saveFavorites();
  renderNetworkFavorites();
  renderNetworkLogs();
  showToast("已删除 TCP/UDP 收藏");
}

function editNetworkFavoriteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isNetworkFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  fillNetworkSendFormFromLog(favoriteItem);
  state.networkTab = "history";
  renderNetworkTabs();
  showToast("已填入 TCP/UDP 发送区域");
}

async function resendNetworkFavoriteByIndex(favoriteIndex, button) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isNetworkFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  try {
    button.disabled = true;
    await sendNetworkLogItem(favoriteItem);
    showToast("TCP/UDP 收藏已再次发送");
  } catch (error) {
    showToast(error.message || "TCP/UDP 收藏发送失败", true);
  } finally {
    button.disabled = false;
  }
}

function editNetworkFavoriteNoteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isNetworkFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  state.editingNetworkFavoriteNoteIndex = favoriteIndex;
  renderNetworkFavorites();
  focusNetworkFavoriteNoteInput(favoriteIndex);
}

async function saveNetworkFavoriteNoteByIndex(favoriteIndex, forcedNote) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isNetworkFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  const noteInput = elements.networkFavoritesList.querySelector(
    `.publish-favorites-note-input[data-network-favorite-index="${favoriteIndex}"]`
  );
  const nextNote = forcedNote ?? noteInput?.value ?? "";

  favoriteItem.note = nextNote.trim();
  state.editingNetworkFavoriteNoteIndex = null;
  syncNetworkLogNoteFromFavorite(favoriteItem);
  await saveFavorites();
  renderNetworkFavorites();
  renderNetworkLogs();
  showToast(favoriteItem.note ? "备注已更新" : "备注已清空");
}

function cancelNetworkFavoriteNoteEdit() {
  state.editingNetworkFavoriteNoteIndex = null;
  renderNetworkFavorites();
}

function focusNetworkFavoriteNoteInput(favoriteIndex) {
  requestAnimationFrame(() => {
    const noteInput = elements.networkFavoritesList.querySelector(
      `.publish-favorites-note-input[data-network-favorite-index="${favoriteIndex}"]`
    );
    if (!noteInput) {
      return;
    }

    noteInput.focus();
    noteInput.select();
  });
}

function syncNetworkLogNoteFromFavorite(favoriteItem) {
  state.networkLogs.forEach((logItem) => {
    if (isSameNetworkFavorite(favoriteItem, logItem)) {
      logItem.note = favoriteItem.note || "";
    }
  });
}

function addCurrentWebSocketFavorite() {
  const message = elements.websocketMessageInput.value;
  if (!message.trim()) {
    showToast("请输入要收藏的 WebSocket 内容", true);
    return;
  }

  const isServerChannel = elements.websocketSendChannelSelect.value === "server";
  const serverTarget = isServerChannel ? elements.websocketServerTargetSelect.value : "";
  const serverTargetText = serverTarget || "全部客户端";
  const clientUrl = getWebSocketClientUrlForConfig();
  const item = {
    time: new Date().toISOString(),
    topic: isServerChannel ? "WebSocket 服务端" : "WebSocket",
    message,
    messageType: Number(elements.websocketMessageTypeSelect.value) || 0,
    isSent: true,
    clientId: isServerChannel ? serverTargetText : clientUrl,
    clientIp: isServerChannel ? getLocalWebSocketServerAddress() : getWebSocketDisplayHost(clientUrl),
    websocketChannel: isServerChannel ? "server" : "client",
  };

  const existingIndex = state.favorites.findIndex((favorite) => isSameWebSocketFavorite(favorite, item));
  if (existingIndex >= 0) {
    state.websocketTab = "favorites";
    state.editingWebSocketFavoriteNoteIndex = existingIndex;
    renderWebSocketTabs();
    focusWebSocketFavoriteNoteInput(existingIndex);
    showToast("该内容已收藏，可直接编辑备注");
    return;
  }

  state.favorites.push(createWebSocketFavoriteItem(item));
  state.websocketTab = "favorites";
  state.editingWebSocketFavoriteNoteIndex = state.favorites.length - 1;
  saveFavorites();
  renderWebSocketTabs();
  renderWebSocketLogs();
  focusWebSocketFavoriteNoteInput(state.editingWebSocketFavoriteNoteIndex);
  showToast("已加入 WebSocket 收藏，可直接填写备注");
}

async function resendWebSocketLogItemByIndex(logIndex, button) {
  const logItem = state.websocketLogs[logIndex];
  if (!logItem || isWebSocketSystemLog(logItem)) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  try {
    button.disabled = true;
    await sendWebSocketItem(logItem);
    showToast("WebSocket 内容已再次发送");
  } catch (error) {
    showToast(error.message || "WebSocket 再次发送失败", true);
  } finally {
    button.disabled = false;
  }
}

function editWebSocketLogItemByIndex(logIndex) {
  const logItem = state.websocketLogs[logIndex];
  if (!logItem || isWebSocketSystemLog(logItem)) {
    showToast("日志已变化，请重新选择消息", true);
    return;
  }

  fillWebSocketFormFromItem(logItem);
  showToast("已填入 WebSocket 发送区域");
}

function editWebSocketLogNoteByIndex(logIndex) {
  const logItem = state.websocketLogs[logIndex];
  if (!logItem || isWebSocketSystemLog(logItem)) {
    showToast("日志已变化，请重新选择", true);
    return;
  }

  state.editingWebSocketLogNoteIndex = logIndex;
  renderWebSocketLogs();
  focusWebSocketLogNoteInput(logIndex);
}

async function saveWebSocketLogNoteByIndex(logIndex, forcedNote) {
  const logItem = state.websocketLogs[logIndex];
  if (!logItem || isWebSocketSystemLog(logItem)) {
    showToast("日志已变化，请重新选择", true);
    return;
  }

  const noteInput = elements.websocketLogList.querySelector(
    `.publish-favorites-note-input[data-websocket-log-index="${logIndex}"]`
  );
  const nextNote = forcedNote ?? noteInput?.value ?? "";

  logItem.note = nextNote.trim();
  state.editingWebSocketLogNoteIndex = null;

  const favoriteItem = state.favorites.find((favorite) => isSameWebSocketFavorite(favorite, logItem));
  if (favoriteItem) {
    favoriteItem.note = logItem.note;
    await saveFavorites();
    if (state.websocketTab === "favorites") {
      renderWebSocketFavorites();
    }
  }

  renderWebSocketLogs();
  showToast(logItem.note ? "备注已更新" : "备注已清空");
}

function cancelWebSocketLogNoteEdit() {
  state.editingWebSocketLogNoteIndex = null;
  renderWebSocketLogs();
}

function focusWebSocketLogNoteInput(logIndex) {
  requestAnimationFrame(() => {
    const noteInput = elements.websocketLogList.querySelector(
      `.publish-favorites-note-input[data-websocket-log-index="${logIndex}"]`
    );
    if (!noteInput) {
      return;
    }

    noteInput.focus();
    noteInput.select();
  });
}

function toggleWebSocketFavoriteByIndex(logIndex) {
  const logItem = state.websocketLogs[logIndex];
  if (!logItem || isWebSocketSystemLog(logItem)) {
    showToast("当前日志不支持收藏", true);
    return;
  }

  const existingIndex = state.favorites.findIndex((favorite) => isSameWebSocketFavorite(favorite, logItem));
  if (existingIndex >= 0) {
    state.favorites.splice(existingIndex, 1);
    state.editingWebSocketFavoriteNoteIndex = null;
    showToast("已取消收藏");
  } else {
    state.favorites.push(createWebSocketFavoriteItem(logItem));
    state.websocketTab = "favorites";
    state.editingWebSocketFavoriteNoteIndex = state.favorites.length - 1;
    showToast("已加入 WebSocket 收藏，可直接填写备注");
  }

  saveFavorites();
  renderWebSocketLogs();
  renderWebSocketTabs();
  if (state.editingWebSocketFavoriteNoteIndex !== null) {
    focusWebSocketFavoriteNoteInput(state.editingWebSocketFavoriteNoteIndex);
  }
}

function deleteWebSocketFavoriteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isWebSocketFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  state.favorites.splice(favoriteIndex, 1);
  state.editingWebSocketFavoriteNoteIndex = null;
  saveFavorites();
  renderWebSocketFavorites();
  renderWebSocketLogs();
  showToast("已删除 WebSocket 收藏");
}

function editWebSocketFavoriteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isWebSocketFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  fillWebSocketFormFromItem(favoriteItem);
  state.websocketTab = "history";
  renderWebSocketTabs();
  showToast("已填入 WebSocket 发送区域");
}

async function resendWebSocketFavoriteByIndex(favoriteIndex, button) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isWebSocketFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  try {
    button.disabled = true;
    await sendWebSocketItem(favoriteItem);
    showToast("WebSocket 收藏已再次发送");
  } catch (error) {
    showToast(error.message || "WebSocket 收藏发送失败", true);
  } finally {
    button.disabled = false;
  }
}

function editWebSocketFavoriteNoteByIndex(favoriteIndex) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isWebSocketFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  state.editingWebSocketFavoriteNoteIndex = favoriteIndex;
  renderWebSocketFavorites();
  focusWebSocketFavoriteNoteInput(favoriteIndex);
}

async function saveWebSocketFavoriteNoteByIndex(favoriteIndex, forcedNote) {
  const favoriteItem = state.favorites[favoriteIndex];
  if (!isWebSocketFavoriteItem(favoriteItem)) {
    showToast("收藏已变化，请重新选择", true);
    return;
  }

  const noteInput = elements.websocketFavoritesList.querySelector(
    `.publish-favorites-note-input[data-websocket-favorite-index="${favoriteIndex}"]`
  );
  const nextNote = forcedNote ?? noteInput?.value ?? "";

  favoriteItem.note = nextNote.trim();
  state.editingWebSocketFavoriteNoteIndex = null;
  syncWebSocketLogNoteFromFavorite(favoriteItem);
  await saveFavorites();
  renderWebSocketFavorites();
  renderWebSocketLogs();
  showToast(favoriteItem.note ? "备注已更新" : "备注已清空");
}

function cancelWebSocketFavoriteNoteEdit() {
  state.editingWebSocketFavoriteNoteIndex = null;
  renderWebSocketFavorites();
}

function focusWebSocketFavoriteNoteInput(favoriteIndex) {
  requestAnimationFrame(() => {
    const noteInput = elements.websocketFavoritesList.querySelector(
      `.publish-favorites-note-input[data-websocket-favorite-index="${favoriteIndex}"]`
    );
    if (!noteInput) {
      return;
    }

    noteInput.focus();
    noteInput.select();
  });
}

function syncWebSocketLogNoteFromFavorite(favoriteItem) {
  state.websocketLogs.forEach((logItem) => {
    if (isSameWebSocketFavorite(favoriteItem, logItem)) {
      logItem.note = favoriteItem.note || "";
    }
  });
}

async function sendWebSocketItem(item) {
  if (getWebSocketChannelFromItem(item) === "server") {
    await window.mqttApi.sendWebSocketServer({
      clientId: getWebSocketServerTargetFromItem(item),
      messageType: Number(item.messageType) || 0,
      message: item.message ?? "",
    });
    return;
  }

  await window.mqttApi.sendWebSocket({
    messageType: Number(item.messageType) || 0,
    message: item.message ?? "",
  });
}

function fillWebSocketFormFromItem(item) {
  const channel = getWebSocketChannelFromItem(item);
  elements.websocketSendChannelSelect.value = channel;

  if (channel === "server") {
    renderWebSocketSendTargets();
    elements.websocketServerTargetSelect.value = getWebSocketServerTargetFromItem(item);
  } else if (item.clientId || item.url) {
    elements.websocketUrlInput.value = String(item.clientId || item.url || "");
  }

  elements.websocketMessageTypeSelect.value = String(Number(item.messageType) || 0);
  elements.websocketMessageInput.value = String(item.message ?? "");
  elements.websocketMessageInput.focus();
  scheduleConfigSync();
}

async function resendPublishHistoryByIndex(historyIndex, button) {
  const historyItem = state.publishHistory[historyIndex];
  if (!historyItem) {
    showToast("历史发布已变化，请重新选择消息", true);
    return;
  }

  await resendPublishItem(historyItem, button);
}

function editPublishHistoryByIndex(historyIndex) {
  const historyItem = state.publishHistory[historyIndex];
  if (!historyItem) {
    showToast("历史发布已变化，请重新选择消息", true);
    return;
  }

  editPublishItem(historyItem);
}

async function resendPublishItem(item, button) {
  try {
    button.disabled = true;
    // 历史发布和日志重发共用相同字段，避免不同入口对二进制载荷的处理不一致。
    await window.mqttApi.publish({
      topic: item.topic,
      messageType: Number(item.messageType) || 0,
      message: item.message,
    });
    showToast("消息已再次发送");
  } catch (error) {
    showToast(error.message || "再次发送失败", true);
  } finally {
    button.disabled = false;
  }
}

function editPublishItem(item) {
  // 复用日志里保存的发送类型，避免 Base64/十六进制消息回填后类型丢失。
  elements.publishTopicInput.value = item.topic;
  elements.publishTypeSelect.value = String(Number(item.messageType) || 0);
  elements.publishMessageInput.value = String(item.message ?? "");
  state.publishTab = "compose";
  renderPublishTabs();
  elements.publishMessageInput.focus();
  showToast("已填入消息发布区域");
}

async function handleConnectToggle() {
  try {
    elements.connectButton.disabled = true;

    if (state.isConnected) {
      await window.mqttApi.disconnect();
      showToast("连接已断开");
      return;
    }

    await window.mqttApi.connect(getConnectionPayload());
    showToast("连接成功");
  } catch (error) {
    showToast(error.message || "连接操作失败", true);
  } finally {
    elements.connectButton.disabled = false;
  }
}

async function handleServerToggle() {
  try {
    elements.serverToggleButton.disabled = true;

    if (state.isServerRunning) {
      await window.mqttApi.stopServer();
      showToast("MQTT 服务器已停止");
      return;
    }

    await window.mqttApi.startServer({
      serverListenPort: Number(elements.serverListenPortInput.value) || 1883,
    });
    showToast("MQTT 服务器已启动");
  } catch (error) {
    showToast(error.message || "服务端操作失败", true);
  } finally {
    elements.serverToggleButton.disabled = false;
  }
}

async function handleAddSubscription() {
  const topic = elements.subscriptionInput.value.trim();
  if (!topic) {
    showToast("请输入订阅主题", true);
    return;
  }

  try {
    elements.addSubscriptionButton.disabled = true;
    await window.mqttApi.addSubscription(topic);
    elements.subscriptionInput.value = "";
    showToast("订阅已添加");
  } catch (error) {
    showToast(error.message || "添加订阅失败", true);
  } finally {
    elements.addSubscriptionButton.disabled = false;
  }
}

async function handlePublish() {
  try {
    elements.publishButton.disabled = true;
    await window.mqttApi.publish({
      topic: elements.publishTopicInput.value.trim(),
      messageType: Number(elements.publishTypeSelect.value),
      message: elements.publishMessageInput.value,
    });
    showToast("消息已发送");
  } catch (error) {
    showToast(error.message || "发送失败", true);
  } finally {
    elements.publishButton.disabled = false;
  }
}

async function handleTcpClientToggle() {
  if (getTcpClientTargetMode() === "range") {
    showToast("IP 段模式无需先连接，填写内容后直接发送", true);
    return;
  }

  try {
    elements.tcpClientToggleButton.disabled = true;

    if (state.tcpClientConnected) {
      await window.mqttApi.disconnectTcpClient();
      showToast("TCP 客户端已断开");
      return;
    }

    await window.mqttApi.connectTcpClient({
      host: elements.tcpClientHostInput.value.trim(),
      port: getPortValue(elements.tcpClientPortInput, 9000),
    });
    showToast("TCP 客户端已连接");
  } catch (error) {
    showToast(error.message || "TCP 客户端操作失败", true);
  } finally {
    elements.tcpClientToggleButton.disabled = false;
  }
}

async function handleTcpClientPing() {
  try {
    elements.tcpClientPingButton.disabled = true;
    const isRangeMode = getTcpClientTargetMode() === "range";
    const result = await window.mqttApi.pingNetworkTargets({
      source: "TCP 客户端",
      host: isRangeMode ? "" : elements.tcpClientHostInput.value.trim(),
      ipRange: isRangeMode ? getRequiredIpRange(elements.tcpClientIpRangeInput) : "",
    });
    showToast(`TCP Ping 完成：通 ${result.reachable}/${result.total}`);
  } catch (error) {
    showToast(error.message || "TCP Ping 检测失败", true);
  } finally {
    elements.tcpClientPingButton.disabled = false;
  }
}

async function handleTcpServerToggle() {
  try {
    elements.tcpServerToggleButton.disabled = true;

    if (state.isTcpServerRunning) {
      await window.mqttApi.stopTcpServer();
      showToast("TCP 服务端已停止");
      return;
    }

    await window.mqttApi.startTcpServer({
      port: getPortValue(elements.tcpServerPortInput, 9000),
    });
    showToast("TCP 服务端已启动");
  } catch (error) {
    showToast(error.message || "TCP 服务端操作失败", true);
  } finally {
    elements.tcpServerToggleButton.disabled = false;
  }
}

async function handleUdpClientToggle() {
  try {
    elements.udpClientToggleButton.disabled = true;

    if (state.udpClientReady) {
      await window.mqttApi.closeUdpClient();
      showToast("UDP 客户端已关闭");
      return;
    }

    await window.mqttApi.openUdpClient({
      host: getUdpClientTargetMode() === "range" ? "" : elements.udpClientHostInput.value.trim(),
      port: getPortValue(elements.udpClientPortInput, 9000),
      localPort: getOptionalPortValue(elements.udpClientLocalPortInput),
    });
    showToast("UDP 客户端已打开");
  } catch (error) {
    showToast(error.message || "UDP 客户端操作失败", true);
  } finally {
    elements.udpClientToggleButton.disabled = false;
  }
}

async function handleUdpClientPing() {
  try {
    elements.udpClientPingButton.disabled = true;
    const isRangeMode = getUdpClientTargetMode() === "range";
    const result = await window.mqttApi.pingNetworkTargets({
      source: "UDP 客户端",
      host: isRangeMode ? "" : elements.udpClientHostInput.value.trim(),
      ipRange: isRangeMode ? getRequiredIpRange(elements.udpClientIpRangeInput) : "",
    });
    showToast(`UDP Ping 完成：通 ${result.reachable}/${result.total}`);
  } catch (error) {
    showToast(error.message || "UDP Ping 检测失败", true);
  } finally {
    elements.udpClientPingButton.disabled = false;
  }
}

async function handleUdpServerToggle() {
  try {
    elements.udpServerToggleButton.disabled = true;

    if (state.isUdpServerRunning) {
      await window.mqttApi.stopUdpServer();
      showToast("UDP 服务端已停止");
      return;
    }

    await window.mqttApi.startUdpServer({
      port: getPortValue(elements.udpServerPortInput, 9000),
    });
    showToast("UDP 服务端已启动");
  } catch (error) {
    showToast(error.message || "UDP 服务端操作失败", true);
  } finally {
    elements.udpServerToggleButton.disabled = false;
  }
}

async function handleWebSocketConnectToggle() {
  try {
    elements.websocketConnectButton.disabled = true;

    if (state.webSocketConnected) {
      await window.mqttApi.disconnectWebSocket();
      showToast("WebSocket 已断开");
      return;
    }

    const url = getWebSocketClientUrl();

    await window.mqttApi.connectWebSocket({
      url,
      messageType: Number(elements.websocketMessageTypeSelect.value),
    });
    showToast("WebSocket 连接成功");
  } catch (error) {
    showToast(error.message || "WebSocket 操作失败", true);
  } finally {
    elements.websocketConnectButton.disabled = false;
  }
}

async function handleWebSocketSend() {
  try {
    elements.websocketSendButton.disabled = true;
    if (elements.websocketSendChannelSelect.value === "server") {
      await window.mqttApi.sendWebSocketServer({
        clientId: elements.websocketServerTargetSelect.value,
        messageType: Number(elements.websocketMessageTypeSelect.value),
        message: elements.websocketMessageInput.value,
      });
    } else {
      await window.mqttApi.sendWebSocket({
        messageType: Number(elements.websocketMessageTypeSelect.value),
        message: elements.websocketMessageInput.value,
      });
    }
    showToast("WebSocket 消息已发送");
  } catch (error) {
    showToast(error.message || "WebSocket 发送失败", true);
  } finally {
    elements.websocketSendButton.disabled = false;
  }
}

async function handleWebSocketServerToggle() {
  try {
    elements.websocketServerToggleButton.disabled = true;

    if (state.isWebSocketServerRunning) {
      await window.mqttApi.stopWebSocketServer();
      showToast("WebSocket 服务端已停止");
      return;
    }

    await window.mqttApi.startWebSocketServer({
      port: getPortValue(elements.websocketServerPortInput, 8081),
    });
    showToast("WebSocket 服务端已启动");
  } catch (error) {
    showToast(error.message || "WebSocket 服务端操作失败", true);
  } finally {
    elements.websocketServerToggleButton.disabled = false;
  }
}

function getWebSocketClientUrl() {
  const url = elements.websocketUrlInput.value.trim();
  if (!url) {
    throw new Error("请输入完整 WebSocket 地址");
  }

  if (!/^wss?:\/\//i.test(url)) {
    throw new Error("完整 WebSocket 地址必须以 ws:// 或 wss:// 开头");
  }

  return url;
}

async function handleNetworkSend() {
  const channel = elements.networkSendChannelSelect.value;
  const payload = {
    messageType: Number(elements.networkMessageTypeSelect.value),
    message: elements.networkMessageInput.value,
  };

  try {
    elements.networkSendButton.disabled = true;
    let sendResult = null;

    if (channel === "tcp-client") {
      if (getTcpClientTargetMode() === "range") {
        sendResult = await window.mqttApi.sendTcpClient({
          ...payload,
          ipRange: getRequiredIpRange(elements.tcpClientIpRangeInput),
          port: getPortValue(elements.tcpClientPortInput, 9000),
        });
      } else {
        sendResult = await window.mqttApi.sendTcpClient(payload);
      }
    } else if (channel === "tcp-server") {
      sendResult = await window.mqttApi.sendTcpServer({
        ...payload,
        clientId: elements.networkTcpClientTargetSelect.value,
      });
    } else if (channel === "udp-client") {
      const udpPayload = {
        ...payload,
        port: getPortValue(elements.udpClientPortInput, 9000),
      };
      if (getUdpClientTargetMode() === "range") {
        udpPayload.ipRange = getRequiredIpRange(elements.udpClientIpRangeInput);
      } else {
        udpPayload.host = elements.udpClientHostInput.value.trim();
      }
      sendResult = await window.mqttApi.sendUdpClient(udpPayload);
    } else if (channel === "udp-server") {
      sendResult = await window.mqttApi.sendUdpServer({
        ...payload,
        host: elements.networkUdpTargetHostInput.value.trim(),
        port: getPortValue(elements.networkUdpTargetPortInput, 9000),
      });
    }

    showToast(getNetworkSendSuccessText(sendResult));
  } catch (error) {
    showToast(error.message || "TCP/UDP 发送失败", true);
  } finally {
    elements.networkSendButton.disabled = false;
  }
}

function handleNetworkFormat() {
  const rawText = elements.networkMessageInput.value.trim();
  if (!rawText) {
    showToast("请输入要格式化的内容", true);
    return;
  }

  try {
    const parsed = JSON.parse(rawText);
    elements.networkMessageInput.value = JSON.stringify(parsed, null, 2);
    showToast("内容已格式化");
  } catch (error) {
    showToast(`内容不是有效 JSON：${error.message}`, true);
  }
}

async function sendNetworkLogItem(item) {
  const payload = {
    messageType: Number(item.messageType) || 0,
    message: item.message ?? "",
  };

  if (item.topic === "TCP 客户端") {
    const endpoint = parseEndpoint(item.clientId);
    if (endpoint.host && parseIpRange(endpoint.host)) {
      await window.mqttApi.sendTcpClient({
        ...payload,
        ipRange: endpoint.host,
        port: endpoint.port || getPortValue(elements.tcpClientPortInput, 9000),
      });
      return;
    }

    await window.mqttApi.sendTcpClient(payload);
    return;
  }

  if (item.topic === "TCP 服务端") {
    await window.mqttApi.sendTcpServer({
      ...payload,
      clientId: getTcpServerTargetFromLog(item),
    });
    return;
  }

  if (item.topic === "UDP 客户端") {
    const endpoint = parseEndpoint(item.clientId);
    if (endpoint.host && parseIpRange(endpoint.host)) {
      await window.mqttApi.sendUdpClient({
        ...payload,
        ipRange: endpoint.host,
        port: endpoint.port || getPortValue(elements.udpClientPortInput, 9000),
      });
      return;
    }

    await window.mqttApi.sendUdpClient({
      ...payload,
      host: endpoint.host || elements.udpClientHostInput.value.trim(),
      port: endpoint.port || getPortValue(elements.udpClientPortInput, 9000),
    });
    return;
  }

  if (item.topic === "UDP 服务端") {
    const endpoint = parseEndpoint(item.clientId);
    await window.mqttApi.sendUdpServer({
      ...payload,
      host: endpoint.host,
      port: endpoint.port,
    });
    return;
  }

  throw new Error("当前日志不支持再次发送");
}

function fillNetworkSendFormFromLog(item) {
  const channel = getNetworkChannelFromTopic(item.topic);
  const endpoint = parseEndpoint(item.clientId);

  if (channel) {
    elements.networkSendChannelSelect.value = channel;
  }

  elements.networkMessageTypeSelect.value = String(Number(item.messageType) || 0);
  elements.networkMessageInput.value = String(item.message ?? "");

  if (channel === "tcp-client") {
    if (endpoint.host && parseIpRange(endpoint.host)) {
      elements.tcpClientTargetModeSelect.value = "range";
      elements.tcpClientIpRangeInput.value = endpoint.host;
    } else if (endpoint.host) {
      elements.tcpClientTargetModeSelect.value = "single";
      elements.tcpClientHostInput.value = endpoint.host;
    }
    if (endpoint.port) {
      elements.tcpClientPortInput.value = String(endpoint.port);
    }
    renderNetworkClientTargetModes();
    renderNetworkSendTargets();
  } else if (channel === "tcp-server") {
    renderNetworkSendTargets();
    elements.networkTcpClientTargetSelect.value = getTcpServerTargetFromLog(item);
  } else if (channel === "udp-client") {
    if (endpoint.host && parseIpRange(endpoint.host)) {
      elements.udpClientTargetModeSelect.value = "range";
      elements.udpClientIpRangeInput.value = endpoint.host;
    } else if (endpoint.host) {
      elements.udpClientTargetModeSelect.value = "single";
      elements.udpClientHostInput.value = endpoint.host;
    }
    if (endpoint.port) {
      elements.udpClientPortInput.value = String(endpoint.port);
    }
    renderNetworkClientTargetModes();
    renderNetworkSendTargets();
  } else if (channel === "udp-server") {
    if (endpoint.host) {
      elements.networkUdpTargetHostInput.value = endpoint.host;
    }
    if (endpoint.port) {
      elements.networkUdpTargetPortInput.value = String(endpoint.port);
    }
    renderNetworkSendTargets();
  } else {
    renderNetworkSendTargets();
  }

  elements.networkMessageInput.focus();
}

function getNetworkChannelFromTopic(topic) {
  const channels = {
    "TCP 客户端": "tcp-client",
    "TCP 服务端": "tcp-server",
    "UDP 客户端": "udp-client",
    "UDP 服务端": "udp-server",
  };

  return channels[topic] || "";
}

function getTcpServerTargetFromLog(item) {
  const clientId = String(item.clientId || "").trim();
  if (!clientId || clientId.startsWith("广播 ")) {
    return "";
  }

  // 保留原始客户端 ID，让主进程在客户端已断开时明确报错，避免误退化为“广播全部客户端”。
  return clientId;
}

function getTcpClientTargetMode() {
  return normalizeNetworkTargetMode(elements.tcpClientTargetModeSelect.value);
}

function getUdpClientTargetMode() {
  return normalizeNetworkTargetMode(elements.udpClientTargetModeSelect.value);
}

function normalizeNetworkTargetMode(value) {
  return value === "range" ? "range" : "single";
}

function getRequiredIpRange(input) {
  const ipRange = input.value.trim();
  if (!ipRange) {
    throw new Error("请输入 IP 段");
  }
  if (!parseIpRange(ipRange)) {
    throw new Error("IP 段格式错误，例如：10.0.3.1-10.0.3.254");
  }
  return ipRange;
}

function getNetworkSendSuccessText(result) {
  const total = Number(result?.total) || 0;
  if (total > 1) {
    const sent = Number(result?.sent) || 0;
    const failed = Number(result?.failed) || 0;
    return `TCP/UDP 内容已发送：成功 ${sent}/${total}，失败 ${failed}`;
  }

  return "TCP/UDP 内容已发送";
}

function parseEndpoint(value) {
  const text = String(value || "").trim();
  const match = text.match(/^(.+):(\d{1,5})$/);
  if (!match) {
    return { host: "", port: 0 };
  }

  const port = Number(match[2]);
  return {
    host: match[1],
    port: port >= 1 && port <= 65535 ? port : 0,
  };
}

function handlePublishFormat() {
  const rawText = elements.publishMessageInput.value.trim();
  if (!rawText) {
    showToast("请输入要格式化的消息内容", true);
    return;
  }

  try {
    // 只在内容本身是合法 JSON 时改写输入框，避免把普通文本、Base64 或十六进制消息误处理。
    const parsed = JSON.parse(rawText);
    elements.publishMessageInput.value = JSON.stringify(parsed, null, 2);
    showToast("消息内容已格式化");
  } catch (error) {
    showToast(`消息内容不是有效 JSON：${error.message}`, true);
  }
}

function getConnectionPayload() {
  return {
    server: elements.serverInput.value.trim(),
    port: Number(elements.portInput.value) || 1883,
    serverListenPort: Number(elements.serverListenPortInput.value) || 1883,
    username: elements.usernameInput.value.trim(),
    password: elements.passwordInput.value,
    clientId: elements.clientIdInput.value.trim() || createDefaultClientId(),
    tcpClientHost: elements.tcpClientHostInput.value.trim(),
    tcpClientTargetMode: getTcpClientTargetMode(),
    tcpClientIpRange: elements.tcpClientIpRangeInput.value.trim(),
    tcpClientPort: Number(elements.tcpClientPortInput.value) || 9000,
    tcpServerListenPort: Number(elements.tcpServerPortInput.value) || 9000,
    udpClientHost: elements.udpClientHostInput.value.trim(),
    udpClientTargetMode: getUdpClientTargetMode(),
    udpClientIpRange: elements.udpClientIpRangeInput.value.trim(),
    udpClientPort: Number(elements.udpClientPortInput.value) || 9000,
    udpClientLocalPort: Number(elements.udpClientLocalPortInput.value) || 0,
    udpServerListenPort: Number(elements.udpServerPortInput.value) || 9000,
    websocketUrl: getWebSocketClientUrlForConfig(),
    websocketServerListenPort: Number(elements.websocketServerPortInput.value) || 8081,
    websocketMessageType: Number(elements.websocketMessageTypeSelect.value),
    networkSendType: Number(elements.networkMessageTypeSelect.value) || 1,
    subscriptions: [...state.subscriptions],
  };
}

function getWebSocketClientUrlForConfig() {
  try {
    return getWebSocketClientUrl();
  } catch {
    return elements.websocketUrlInput.value.trim();
  }
}

function scheduleConfigSync() {
  clearTimeout(configSyncTimer);
  configSyncTimer = setTimeout(async () => {
    try {
      await window.mqttApi.updateConfig(getConnectionPayload());
    } catch (error) {
      showToast(error.message || "保存配置失败", true);
    }
  }, 300);
}

function getPortValue(input, fallback) {
  const value = Number(input.value) || fallback;
  if (value < 1 || value > 65535) {
    throw new Error("端口范围必须是 1-65535");
  }

  return value;
}

function getOptionalPortValue(input) {
  const rawValue = input.value.trim();
  if (!rawValue) {
    return 0;
  }

  const value = Number(rawValue);
  if (!Number.isInteger(value) || value < 0 || value > 65535) {
    throw new Error("本地端口范围必须是 0-65535，0 表示随机端口");
  }

  return value;
}

function isNetworkLog(item) {
  return ["TCP 客户端", "TCP 服务端", "UDP 客户端", "UDP 服务端", "TCP/UDP 系统", "TCP/UDP Ping"].includes(String(item?.topic || ""))
    || (item?.topic === "系统" && /^\[(TCP|UDP) /.test(String(item?.message || "")));
}

function isBroadcastLog(item) {
  return ["UDP 广播", "UDP 广播监听"].includes(String(item?.topic || ""));
}

function normalizeNetworkLog(item) {
  if (item?.topic === "系统") {
    return {
      ...item,
      topic: "TCP/UDP 系统",
      clientId: item.clientId || "系统",
      clientIp: item.clientIp || "本机",
    };
  }

  return item;
}

function isWebSocketLog(item) {
  return ["WebSocket", "WebSocket 系统", "WebSocket 服务端", "WebSocket 服务端系统"].includes(String(item?.topic || ""));
}

function normalizeWebSocketLog(item) {
  const clientUrl = getWebSocketClientUrlForConfig();
  return {
    ...item,
    clientId: item.clientId || clientUrl || "未记录地址",
    clientIp: item.clientIp || getWebSocketDisplayHost(item.clientId || clientUrl),
  };
}

function normalizePlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value;
}

function isNetworkFavoriteItem(item) {
  return item?.source === "network";
}

function isWebSocketFavoriteItem(item) {
  return item?.source === "websocket";
}

function isNetworkFavorite(item) {
  return state.favorites.some((favorite) => isSameNetworkFavorite(favorite, item));
}

function isWebSocketFavorite(item) {
  return state.favorites.some((favorite) => isSameWebSocketFavorite(favorite, item));
}

function isSameNetworkFavorite(favorite, item) {
  const favoriteIsSent = Object.prototype.hasOwnProperty.call(favorite, "isSent")
    ? Boolean(favorite.isSent)
    : Boolean(item.isSent);

  return isNetworkFavoriteItem(favorite)
    && favorite.topic === item.topic
    && favoriteIsSent === Boolean(item.isSent)
    && String(favorite.clientId || "") === String(item.clientId || "")
    && Number(favorite.messageType) === Number(item.messageType)
    && String(favorite.message ?? "") === String(item.message ?? "");
}

function isSameWebSocketFavorite(favorite, item) {
  const favoriteIsSent = Object.prototype.hasOwnProperty.call(favorite, "isSent")
    ? Boolean(favorite.isSent)
    : Boolean(item.isSent);

  return isWebSocketFavoriteItem(favorite)
    && favoriteIsSent === Boolean(item.isSent)
    && getWebSocketChannelFromItem(favorite) === getWebSocketChannelFromItem(item)
    && String(favorite.clientId || favorite.url || "") === String(item.clientId || item.url || "")
    && Number(favorite.messageType) === Number(item.messageType)
    && String(favorite.message ?? "") === String(item.message ?? "");
}

function createNetworkFavoriteItem(item) {
  return {
    source: "network",
    time: item.time || new Date().toISOString(),
    topic: item.topic,
    message: String(item.message ?? ""),
    messageType: Number(item.messageType) || 0,
    isSent: Boolean(item.isSent),
    clientId: String(item.clientId || ""),
    clientIp: String(item.clientIp || ""),
    note: String(item.note || "").trim(),
    createdAt: Date.now(),
  };
}

function createWebSocketFavoriteItem(item) {
  const clientUrl = getWebSocketClientUrlForConfig();
  return {
    source: "websocket",
    time: item.time || new Date().toISOString(),
    topic: getWebSocketChannelFromItem(item) === "server" ? "WebSocket 服务端" : "WebSocket",
    message: String(item.message ?? ""),
    messageType: Number(item.messageType) || 0,
    isSent: Boolean(item.isSent),
    clientId: String(item.clientId || item.url || clientUrl),
    clientIp: String(item.clientIp || getWebSocketDisplayHost(item.clientId || clientUrl)),
    websocketChannel: getWebSocketChannelFromItem(item),
    note: String(item.note || "").trim(),
    createdAt: Date.now(),
  };
}

function getNetworkDirectionText(item) {
  if (!Object.prototype.hasOwnProperty.call(item || {}, "isSent")) {
    return "方向未知";
  }

  return item.isSent ? "发送" : "接收";
}

function getWebSocketDirectionText(item) {
  if (!Object.prototype.hasOwnProperty.call(item || {}, "isSent")) {
    return "方向未知";
  }

  return item.isSent ? "发送" : "接收";
}

function getWebSocketDisplayHost(url) {
  try {
    return new URL(String(url || "")).host || "未知";
  } catch {
    return "未知";
  }
}

function isWebSocketSystemLog(item) {
  return item?.topic === "WebSocket 系统" || item?.topic === "WebSocket 服务端系统";
}

function getWebSocketChannelFromItem(item) {
  if (item?.websocketChannel === "server" || item?.topic === "WebSocket 服务端") {
    return "server";
  }

  return "client";
}

function getWebSocketServerTargetFromItem(item) {
  const clientId = String(item?.clientId || "").trim();
  if (!clientId || clientId.startsWith("广播 ") || clientId === "全部客户端") {
    return "";
  }

  return clientId;
}

function getLocalWebSocketServerAddress() {
  return `${state.localIp}:${elements.websocketServerPortInput.value || "8081"}`;
}

function getTopicColor(topic) {
  const palette = [
    "#b14623",
    "#0f766e",
    "#2563eb",
    "#7c3aed",
    "#0f766e",
    "#c2410c",
    "#9f1239",
    "#15803d",
    "#1d4ed8",
    "#7c2d12",
  ];

  let hash = 0;
  for (let index = 0; index < topic.length; index += 1) {
    hash = topic.charCodeAt(index) + ((hash << 5) - hash);
  }

  return palette[Math.abs(hash) % palette.length];
}

function formatLogMessage(message) {
  const text = String(message ?? "");
  const trimmed = text.trim();
  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") {
        return {
          html: escapeHtml(JSON.stringify(parsed, null, 2)),
          isJson: true,
        };
      }
    } catch {
      // 非法 JSON 保持原样显示，避免误判后影响原始消息内容。
    }
  }

  return {
    html: escapeHtml(text),
    isJson: false,
  };
}

function canFormatAsJson(message) {
  const text = String(message ?? "").trim();
  if ((!text.startsWith("{") || !text.endsWith("}")) && (!text.startsWith("[") || !text.endsWith("]"))) {
    return false;
  }

  try {
    const parsed = JSON.parse(text);
    return Boolean(parsed && typeof parsed === "object");
  } catch {
    return false;
  }
}

function getLogKey(item, fallbackIndex) {
  return [
    item.time || fallbackIndex,
    item.topic || "",
    item.isSent ? "sent" : "received",
    item.messageType ?? "",
    item.message ?? "",
  ].join("|");
}

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds) || 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}小时${minutes}分`;
  }

  if (minutes > 0) {
    return `${minutes}分${remainingSeconds}秒`;
  }

  return `${remainingSeconds}秒`;
}

function formatDateTime(value) {
  if (!value) {
    return "未知";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "未知";
  }

  return date.toLocaleString("zh-CN", {
    hour12: false,
  });
}

function getMqttVersionName(version) {
  const normalized = Number(version);
  if (normalized === 3) {
    return "MQTT 3.1";
  }
  if (normalized === 4) {
    return "MQTT 3.1.1";
  }
  if (normalized === 5) {
    return "MQTT 5.0";
  }
  return version ? `MQTT v${version}` : "协议未知";
}

function getMessageTypeName(messageType) {
  const names = {
    0: "UTF-8 文本",
    1: "JSON 文本",
    2: "原始字符串",
    3: "Base64",
    4: "十六进制",
  };

  return names[Number(messageType) || 0] || "未知类型";
}

function createDefaultClientId() {
  if (window.crypto?.randomUUID) {
    return `mqtt_${window.crypto.randomUUID().replaceAll("-", "")}`;
  }

  return `mqtt_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
}

function showToast(message, isError = false) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.style.background = isError ? "rgba(157, 43, 43, 0.92)" : "rgba(30, 22, 15, 0.88)";
  elements.toast.classList.add("show");
  toastTimer = setTimeout(() => {
    elements.toast.classList.remove("show");
  }, 2200);
}

function restoreThemeColor() {
  const savedColor = localStorage.getItem(THEME_COLOR_STORAGE_KEY);
  if (savedColor) {
    applyThemeColor(savedColor);
  }
}

function openThemeColorPicker() {
  if (themeColorDialog) {
    const existingInput = themeColorDialog.querySelector(".theme-color-input");
    existingInput?.focus();
    return;
  }

  const initialColor = normalizeHexColor(localStorage.getItem(THEME_COLOR_STORAGE_KEY)) || getCurrentAccentColor();
  const dialog = document.createElement("div");
  dialog.className = "theme-color-dialog";
  dialog.innerHTML = `
    <div class="theme-color-panel" role="dialog" aria-modal="true" aria-labelledby="theme-color-title">
      <div class="theme-color-header">
        <div>
          <h2 id="theme-color-title">设置主题色</h2>
          <p>选择后会同步更新整个软件的主色、侧栏、按钮和焦点色。</p>
        </div>
        <button class="theme-color-close" type="button" aria-label="关闭">×</button>
      </div>
      <label class="theme-color-picker-row">
        <span>自定义颜色</span>
        <input class="theme-color-input" type="color" value="${initialColor}" />
      </label>
      <div class="theme-color-presets" aria-label="预设主题色">
        ${THEME_COLOR_PRESETS.map((preset) => `
          <button class="theme-color-preset" type="button" data-color="${preset}" style="--preset-color:${preset}" aria-label="主题色 ${preset}"></button>
        `).join("")}
      </div>
      <div class="theme-color-actions">
        <button class="theme-color-reset" type="button">恢复默认</button>
        <div>
          <button class="theme-color-cancel" type="button">取消</button>
          <button class="theme-color-save" type="button">保存</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(dialog);
  themeColorDialog = dialog;

  const colorInput = dialog.querySelector(".theme-color-input");
  const closeDialog = (shouldRestore = false) => {
    if (shouldRestore) {
      applyThemeColor(initialColor);
    }
    dialog.removeEventListener("click", handleBackdropClick);
    document.removeEventListener("keydown", handleThemeDialogKeydown);
    dialog.remove();
    themeColorDialog = null;
  };
  const setDraftColor = (color) => {
    const nextColor = normalizeHexColor(color);
    if (!nextColor) {
      return;
    }
    colorInput.value = nextColor;
    applyThemeColor(nextColor);
  };
  const saveColor = () => {
    const nextColor = normalizeHexColor(colorInput.value) || DEFAULT_THEME_COLOR;
    localStorage.setItem(THEME_COLOR_STORAGE_KEY, nextColor);
    applyThemeColor(nextColor);
    showToast("主题色已更新");
    closeDialog();
  };
  function handleBackdropClick(event) {
    if (event.target === dialog) {
      closeDialog(true);
    }
  }
  function handleThemeDialogKeydown(event) {
    if (event.key === "Escape") {
      closeDialog(true);
    }
  }

  colorInput.addEventListener("input", () => setDraftColor(colorInput.value));
  dialog.querySelector(".theme-color-close").addEventListener("click", () => closeDialog(true));
  dialog.querySelector(".theme-color-cancel").addEventListener("click", () => closeDialog(true));
  dialog.querySelector(".theme-color-save").addEventListener("click", saveColor);
  dialog.querySelector(".theme-color-reset").addEventListener("click", () => setDraftColor(DEFAULT_THEME_COLOR));
  dialog.querySelectorAll("[data-color]").forEach((button) => {
    button.addEventListener("click", () => setDraftColor(button.dataset.color));
  });
  dialog.addEventListener("click", handleBackdropClick);
  document.addEventListener("keydown", handleThemeDialogKeydown);
  colorInput.focus();
}

function applyThemeColor(color) {
  const normalizedColor = normalizeHexColor(color);
  if (!normalizedColor) {
    return;
  }

  const root = document.documentElement;
  const theme = createThemePalette(normalizedColor);

  Object.entries(theme).forEach(([name, value]) => {
    root.style.setProperty(name, value);
  });
}

function getCurrentAccentColor() {
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  return normalizeHexColor(accent) || "#0f766e";
}

function createThemePalette(color) {
  const strongColor = mixHexColors(color, "#0f172a", 0.28);
  const railColor = mixHexColors(color, "#0f172a", 0.78);
  const accentSoft = mixHexColors(color, "#ffffff", 0.82);
  const accentSofter = mixHexColors(color, "#ffffff", 0.9);
  const accentSurface = mixHexColors(color, "#ffffff", 0.94);
  const accentBorder = mixHexColors(color, "#ffffff", 0.68);
  const accentBorderStrong = mixHexColors(color, "#ffffff", 0.48);

  // 主题色是全局皮肤色：这里同步派生页面底色、侧栏、焦点、按钮和信息态，避免只改按钮强调色。
  return {
    "--bg": mixHexColors(color, "#ffffff", 0.94),
    "--bg-strong": mixHexColors(color, "#ffffff", 0.88),
    "--panel": mixHexColors(color, "#ffffff", 0.985),
    "--panel-strong": "#ffffff",
    "--border": hexToRgb(strongColor, 0.16),
    "--muted": mixHexColors(strongColor, "#64748b", 0.62),
    "--accent": color,
    "--accent-strong": strongColor,
    "--accent-alt": mixHexColors(color, "#ffffff", 0.18),
    "--accent-contrast": getReadableTextColor(color),
    "--accent-soft": accentSoft,
    "--accent-softer": accentSofter,
    "--accent-surface": accentSurface,
    "--accent-border": accentBorder,
    "--accent-border-strong": accentBorderStrong,
    "--accent-glow": hexToRgb(color, 0.14),
    "--accent-shadow": hexToRgb(color, 0.2),
    "--success": strongColor,
    "--blue": strongColor,
    "--blue-soft": accentSoft,
    "--rail": railColor,
    "--rail-muted": mixHexColors(color, "#ffffff", 0.68),
    "--rail-accent-overlay": `linear-gradient(180deg, ${hexToRgb(color, 0.16)}, transparent 28%)`,
    "--shadow": `0 14px 34px ${hexToRgb(strongColor, 0.1)}`,
    "--shadow-soft": `0 6px 16px ${hexToRgb(strongColor, 0.08)}`,
  };
}

function normalizeHexColor(hex) {
  const value = String(hex || "").trim();
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : "";
}

function adjustHexColor(hex, delta) {
  const value = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) {
    return "#0f766e";
  }

  const parts = [0, 2, 4].map((index) => {
    const next = Number.parseInt(value.slice(index, index + 2), 16) + delta;
    return Math.max(0, Math.min(255, next)).toString(16).padStart(2, "0");
  });
  return `#${parts.join("")}`;
}

function mixHexColors(hex, targetHex, targetWeight) {
  const source = parseHexColor(hex) || parseHexColor("#0f766e");
  const target = parseHexColor(targetHex) || parseHexColor("#ffffff");
  const weight = Math.max(0, Math.min(1, Number(targetWeight) || 0));

  const toPart = (sourceValue, targetValue) => {
    const mixedValue = Math.round(sourceValue * (1 - weight) + targetValue * weight);
    return mixedValue.toString(16).padStart(2, "0");
  };

  return `#${toPart(source.red, target.red)}${toPart(source.green, target.green)}${toPart(source.blue, target.blue)}`;
}

function parseHexColor(hex) {
  const value = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) {
    return null;
  }

  return {
    red: Number.parseInt(value.slice(0, 2), 16),
    green: Number.parseInt(value.slice(2, 4), 16),
    blue: Number.parseInt(value.slice(4, 6), 16),
  };
}

function getReadableTextColor(hex) {
  const color = parseHexColor(hex);
  if (!color) {
    return "#ffffff";
  }

  const toLinear = (value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * toLinear(color.red) + 0.7152 * toLinear(color.green) + 0.0722 * toLinear(color.blue);
  return luminance > 0.58 ? "#101828" : "#ffffff";
}

function hexToRgb(hex, alpha) {
  const color = parseHexColor(hex);
  if (!color) {
    return `rgba(15, 118, 110, ${alpha})`;
  }

  return `rgba(${color.red}, ${color.green}, ${color.blue}, ${alpha})`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function applyLanScanPayload(payload) {
  if (!payload || typeof payload !== "object") {
    return;
  }

  state.lanScan = {
    ...state.lanScan,
    ipRange: String(payload.ipRange ?? state.lanScan.ipRange ?? ""),
    scannedAt: String(payload.scannedAt ?? state.lanScan.scannedAt ?? ""),
    devices: Array.isArray(payload.devices) ? payload.devices.map(normalizeLanDevice) : state.lanScan.devices,
    total: Number(payload.total ?? state.lanScan.total) || 0,
    completed: Number(payload.completed ?? state.lanScan.completed) || 0,
    percent: Number(payload.percent ?? state.lanScan.percent) || 0,
    isScanning: Boolean(payload.isScanning),
    stage: String(payload.stage || state.lanScan.stage || "done"),
    gatewayMac: String(payload.gatewayMac ?? state.lanScan.gatewayMac ?? ""),
    probeOptions: payload.probeOptions
      ? { ...state.lanScan.probeOptions, ...payload.probeOptions }
      : state.lanScan.probeOptions,
  };
}

function normalizeLanDevice(device) {
  const openPorts = normalizeLanOpenPortEntries(device?.openPorts);
  const scanPort = String(device?.scanPort ?? "").trim();
  const mac = String(device?.mac || "").toUpperCase();
  const latencyValue = device?.latencyMs;

  return {
    // 过滤 bogon 等反向 DNS 噪声名；真实名称缺失时由显示函数回退到 IP。
    hostname: String(device?.hostname || "").trim(),
    type: String(device?.type || "未知设备"),
    ip: String(device?.ip || ""),
    mac,
    vendor: String(device?.vendor || ""),
    isNew: Boolean(device?.isNew),
    discoveredAt: String(device?.discoveredAt || ""),
    openPorts,
    portStatus: String(device?.portStatus || ""),
    scanPort,
    online: device?.online === undefined ? true : Boolean(device.online),
    latencyMs: latencyValue === null || latencyValue === undefined || !Number.isFinite(Number(latencyValue))
      ? null
      : Number(latencyValue),
    sources: Array.isArray(device?.sources) ? device.sources.map((source) => String(source)) : [],
    macVisible: device?.macVisible === undefined ? Boolean(mac) : Boolean(device.macVisible),
    macSource: String(device?.macSource || ""),
    lastSeen: String(device?.lastSeen || ""),
    nameSource: String(device?.nameSource || ""),
  };
}

async function handleLanScanStart() {
  const ipRange = elements.lanIpRangeInput.value.trim();
  if (!ipRange) {
    showToast("请输入 IP 段或 CIDR", true);
    return;
  }

  try {
    state.lanScan = {
      ...state.lanScan,
      ipRange,
      devices: [],
      total: 0,
      completed: 0,
      percent: 0,
      isScanning: true,
      stage: "probing",
      filter: "all",
      detailIp: null,
    };
    renderLanScan();
    await window.mqttApi.startLanScan({
      ipRange,
      ...state.lanScan.probeOptions,
    });
  } catch (error) {
    state.lanScan.isScanning = false;
    state.lanScan.stage = "done";
    renderLanScan();
    showToast(error.message || "局域网扫描失败", true);
  }
}

// 停止正在进行的扫描，后端会在下一个地址开始前退出。
async function handleLanScanStop() {
  try {
    const result = await window.mqttApi.stopLanScan();
    if (result && result.ok === false) {
      showToast(result.message || "当前没有正在进行的扫描", true);
      return;
    }

    state.lanScan.isScanning = false;
    state.lanScan.stage = "done";
    renderLanScan();
    showToast("已停止扫描");
  } catch (error) {
    showToast(error.message || "停止扫描失败", true);
  }
}

async function handleLanPortScanStart() {
  const port = Number(elements.lanPortInput.value);
  if (!port || port < 1 || port > 65535) {
    showToast("请输入有效的端口号（1-65535）", true);
    return;
  }

  if (state.lanScan.devices.length === 0) {
    showToast("请先扫描局域网获取设备列表", true);
    return;
  }

  try {
    state.lanScan = {
      ...state.lanScan,
      isPortScanning: true,
      scanPort: port,
    };
    renderLanScan();

    for (let i = 0; i < state.lanScan.devices.length; i++) {
      const device = state.lanScan.devices[i];
      const results = await Promise.all(
        LAN_PORT_SCAN_PROTOCOLS.map(async (protocol) => ({
          port,
          protocol,
          isOpen: await checkPortOpen(device.ip, port, protocol),
        }))
      );
      const openedEntries = results
        .filter((result) => result.isOpen)
        .map((result) => createLanOpenPortEntry(result.port, result.protocol));

      device.portStatus = openedEntries.length ? "open" : "closed";
      device.scanPort = `${port}/TCP+UDP`;
      // 指定端口扫描会覆盖这个端口的 TCP/UDP 旧结果，再合并新结果，避免协议状态残留。
      const previousOpenPorts = normalizeLanOpenPortEntries(device.openPorts);
      device.openPorts = normalizeLanOpenPortEntries([
        ...previousOpenPorts.filter((openPort) => openPort.port !== port),
        ...openedEntries,
      ]);
      renderLanScan();
    }

    state.lanScan.isPortScanning = false;
    renderLanScan();
    const openCount = state.lanScan.devices.filter(d => d.portStatus === "open").length;
    showToast(`端口扫描完成，发现 ${openCount} 台设备开放 TCP/UDP 端口 ${port}`);
  } catch (error) {
    state.lanScan.isPortScanning = false;
    renderLanScan();
    showToast(error.message || "端口扫描失败", true);
  }
}

function checkPortOpen(ip, port, protocol = "TCP") {
  return window.mqttApi.checkPortOpen(ip, port, protocol);
}

function handleLanDeviceTableClick(event) {
  const button = event.target.closest("[data-lan-action]");
  if (!button) {
    return;
  }

  const ip = button.dataset.lanIp;
  const action = button.dataset.lanAction;

  if (!ip) {
    return;
  }

  if (action === "scan") {
    // 如果正在扫描该IP，则停止该IP的扫描
    if (isLanIpScanningPort(ip)) {
      state.lanScan.portStopFlags.set(ip, true);
      showToast(`正在停止 ${ip} 的端口扫描...`);
      return;
    }
    // 否则开始扫描（多 IP 可并发）
    handleLanSingleIpPortScan(ip);
  } else if (action === "detail") {
    // 查看上次扫描结果
    const device = state.lanScan.devices.find(d => d.ip === ip);
    const openPorts = normalizeLanOpenPortEntries(device?.openPorts);
    if (openPorts.length > 0) {
      showLanPortScanPage(ip, openPorts);
    } else {
      showToast("该设备暂无扫描结果", true);
    }
  } else if (action === "ping") {
    handleLanHostRetest(ip);
  } else if (action === "drawer") {
    openLanDeviceDrawer(ip);
  } else if (action === "copy") {
    copyLanDeviceInfo(ip);
  }
}

// 复制单台设备的关键信息，方便粘贴到工单或聊天窗口。
async function copyLanDeviceInfo(ip) {
  const device = state.lanScan.devices.find((item) => item.ip === ip);
  if (!device) {
    return;
  }

  await copyTextToClipboard(getLanDeviceClipboardText(device));
  showToast(`已复制 ${device.ip} 的设备信息`);
}

function getLanDeviceClipboardText(device) {
  const resolvedName = getLanDeviceResolvedName(device);
  const parts = [
    resolvedName ? `名称: ${resolvedName}` : "",
    `IP: ${device.ip}`,
    `MAC: ${device.mac || "不可见"}`,
    `状态: ${device.online ? "在线" : "离线"}`,
    device.latencyMs === null ? "" : `延迟: ${device.latencyMs} ms`,
  ];
  const openPorts = normalizeLanOpenPortEntries(device.openPorts);
  if (openPorts.length) {
    parts.push(`开放端口: ${formatLanOpenPorts(openPorts)}`);
  }

  return parts.filter(Boolean).join("  ");
}

function getLanDeviceResolvedName(device) {
  const hostname = String(device?.hostname || "").trim();
  if (!hostname || hostname === "未解析" || /^bogon$/i.test(hostname) || hostname.toLowerCase() === String(device?.ip || "").toLowerCase()) {
    return "";
  }

  return hostname;
}

function getLanDeviceDisplayName(device) {
  return getLanDeviceResolvedName(device) || device.ip || "未命名设备";
}

function isLanDeviceNamed(device) {
  return Boolean(getLanDeviceResolvedName(device));
}

// 设备头像文字：优先真实名称首字符（区分中英文），无名设备用 IP 最后一段。
function getLanDeviceAvatarText(device) {
  const name = getLanDeviceResolvedName(device);
  if (name) {
    return name.slice(0, 2).toUpperCase();
  }

  const lastSegment = String(device.ip || "").split(".").pop();
  return lastSegment ? lastSegment.slice(-2) : "?";
}

// 用 IP 生成稳定的色相，保证同一台设备每次刷新颜色一致。
function getLanDeviceAvatarStyle(device) {
  const parts = String(device.ip || "").split(".").map((part) => Number.parseInt(part, 10) || 0);
  const seed = (parts[0] * 7 + parts[1] * 13 + parts[2] * 23 + parts[3] * 31) % 360;
  return `--lan-avatar-hue: ${seed}`;
}

// 延迟徽章：按快慢分档，无 ICMP 响应时显示"端口响应"而不是伪造延迟数字。
function getLanLatencyBadge(device) {
  if (!device.online) {
    return '<span class="lan-badge lan-badge-offline">离线</span>';
  }

  if (device.latencyMs === null || device.latencyMs === undefined) {
    return '<span class="lan-badge lan-badge-tcp" title="未响应 ICMP，通过端口探测确认在线">端口响应</span>';
  }

  const latency = Number(device.latencyMs);
  const level = latency < 10 ? "fast" : latency < 50 ? "mid" : "slow";
  return `<span class="lan-badge lan-badge-latency lan-latency-${level}">${latency} ms</span>`;
}

// 在线状态点：扫描中显示脉冲动画，离线设备显示灰点。
function getLanStatusDot(device) {
  if (!device.online) {
    return '<span class="lan-status-dot lan-status-offline" title="离线"></span>';
  }

  const pulsing = state.lanScan.isScanning ? " lan-status-pulsing" : "";
  return `<span class="lan-status-dot lan-status-online${pulsing}" title="在线"></span>`;
}

// MAC 展示：取不到时说明原因，跨网段设备额外提示只能看到网关 MAC。
function getLanMacText(device) {
  if (device.mac) {
    return { text: device.mac, hint: "", missing: false };
  }

  if (device.sources && device.sources.some((source) => source.startsWith("tcp")) === false && !device.online) {
    return { text: "离线设备", hint: "设备当前未响应", missing: true };
  }

  if (!device.online) {
    return { text: "离线设备", hint: "设备当前未响应", missing: true };
  }

  const gatewayHint = state.lanScan.gatewayMac
    ? `本机 ARP 表中只看到网关 MAC（${state.lanScan.gatewayMac}），跨网段设备无法获取真实 MAC。`
    : "跨网段或设备未在本机 ARP 表中留下记录，无法获取真实 MAC。";
  return { text: "跨网段·MAC 不可见", hint: gatewayHint, missing: true };
}

// 探测来源标签，让用户知道"在线"是怎么判断出来的。
function getLanSourceTags(device) {
  const tags = (device.sources || []).map((source) => {
    if (source === "icmp") return "ICMP";
    if (source === "arp") return "ARP";
    if (source === "local") return "本机";
    if (source.startsWith("tcp:")) return source.slice(4);
    return source;
  });

  return [...new Set(tags)];
}

function getLanDeviceCardHtml(device) {
  const mac = getLanMacText(device);
  const openPorts = normalizeLanOpenPortEntries(device.openPorts);
  const sourceTags = getLanSourceTags(device);
  const isPinging = state.lanScan.pingingIp === device.ip;
  const isScanningPort = isLanIpScanningPort(device.ip);
  const portScanProgress = getLanPortScanProgress(device.ip);
  const portScanPercent = portScanProgress
    ? Math.min(100, Math.round((portScanProgress.scanned / portScanProgress.total) * 100))
    : 0;
  const portScanLabel = portScanProgress
    ? `${portScanProgress.scanned}/${portScanProgress.total}`
    : "";

  return `
    <article class="lan-card${device.online ? "" : " lan-card-offline"}${device.isNew ? " lan-card-new" : ""}${isPinging ? " lan-card-pinging" : ""}${isScanningPort ? " lan-card-port-scanning" : ""}"
      tabindex="0"
      role="button"
      data-lan-card-ip="${escapeHtml(device.ip)}"
      aria-label="${escapeHtml(device.ip)}">
      <div class="lan-card-accent" aria-hidden="true"></div>
      <header class="lan-card-head">
        <div class="lan-card-title">
          <div class="lan-card-name-row">
            ${getLanStatusDot(device)}
            <span class="lan-card-name" title="${escapeHtml(device.ip)}">${escapeHtml(device.ip)}</span>
            ${device.isNew ? '<span class="lan-new-tag">新设备</span>' : ""}
          </div>
        </div>
      </header>

      <dl class="lan-card-meta">
        <div class="lan-card-meta-row">
          <dt>MAC</dt>
          <dd class="lan-mac-value${mac.missing ? " lan-mac-missing" : ""}" title="${escapeHtml(mac.hint || mac.text)}">
            <span>${escapeHtml(mac.text)}</span>
            ${mac.missing ? "" : `<button type="button" class="lan-copy-button" data-lan-action="copy" data-lan-ip="${escapeHtml(device.ip)}" title="复制设备信息" aria-label="复制设备信息">⧉</button>`}
          </dd>
        </div>
      </dl>

      ${isScanningPort
        ? `<div class="lan-card-port-progress">
             <div class="lan-card-port-progress-track">
               <div class="lan-card-port-progress-fill" style="width:${portScanPercent}%"></div>
             </div>
             <span class="lan-card-port-progress-text">端口扫描中 ${portScanPercent}% (${portScanLabel})</span>
           </div>`
        : `<div class="lan-card-tags">
             ${getLanCheckedPortHtml(device) || '<span class="lan-port-pill lan-port-pill-empty">未获取端口</span>'}
           </div>`}

      <footer class="lan-card-foot">
        <span class="lan-source-tags" title="在线判定依据">
          ${sourceTags.length ? sourceTags.slice(0, 5).map((tag) => `<span class="lan-source-tag">${escapeHtml(tag)}</span>`).join("") : '<span class="lan-source-tag">—</span>'}
        </span>
        <span class="lan-card-actions">
          <button type="button" class="lan-action-button" data-lan-action="ping" data-lan-ip="${escapeHtml(device.ip)}" ${isPinging ? "disabled" : ""}>${isPinging ? "重测中" : "重测"}</button>
          <button type="button" class="lan-action-button${isScanningPort ? " lan-action-port-scanning" : ""}" data-lan-action="scan" data-lan-ip="${escapeHtml(device.ip)}">${isScanningPort ? `停止 ${portScanPercent}%` : "端口扫描"}</button>
          <button type="button" class="lan-action-button lan-action-primary" data-lan-action="drawer" data-lan-ip="${escapeHtml(device.ip)}">详情</button>
        </span>
      </footer>
    </article>
  `;
}

// 端口扫描进行中时的轻量定向更新：只更新正在扫描的那一张卡片，
// 避免 renderLanScan() 用 innerHTML 重建整个网格导致卡片抖动。
function updateLanCardPortScanProgress(ip, scanned, total) {
  const card = document.querySelector(`.lan-card[data-lan-card-ip="${ip}"]`);
  if (!card) {
    return;
  }
  const percent = Math.min(100, Math.round((scanned / total) * 100));
  const fill = card.querySelector(".lan-card-port-progress-fill");
  const text = card.querySelector(".lan-card-port-progress-text");
  const button = card.querySelector('[data-lan-action="scan"]');
  if (fill) fill.style.width = `${percent}%`;
  if (text) text.textContent = `端口扫描中 ${percent}% (${scanned}/${total})`;
  if (button) {
    button.textContent = `停止 ${percent}%`;
    button.classList.add("lan-action-port-scanning");
  }
}

// 判断指定 IP 是否正在端口扫描
function isLanIpScanningPort(ip) {
  return state.lanScan.portScanningIps.has(ip);
}

// 获取指定 IP 的端口扫描进度
function getLanPortScanProgress(ip) {
  return state.lanScan.portScanProgress.get(ip) || null;
}

// 为指定 IP 注册一个正在进行的端口扫描
function startLanPortScan(ip, total) {
  state.lanScan.portScanningIps.add(ip);
  state.lanScan.portScanProgress.set(ip, { ip, scanned: 0, total, openPorts: [] });
  state.lanScan.portStopFlags.set(ip, false);
}

// 完成/停止指定 IP 的端口扫描，清理状态并渲染
function finishLanPortScan(ip) {
  state.lanScan.portScanningIps.delete(ip);
  state.lanScan.portScanProgress.delete(ip);
  state.lanScan.portStopFlags.delete(ip);
  renderLanScan();
}

function getLanSourceText(device) {
  const tags = getLanSourceTags(device);
  return tags.length ? tags.join(" · ") : "—";
}

function getLanDeviceTableRowHtml(device) {
  const mac = getLanMacText(device);
  const isScanningThisIp = isLanIpScanningPort(device.ip);
  const scanProgress = getLanPortScanProgress(device.ip);
  const scanProgressText = scanProgress
    ? `扫描进度 ${Math.min(100, Math.round((scanProgress.scanned / scanProgress.total) * 100))}% (${scanProgress.scanned}/${scanProgress.total})`
    : "";
  const name = getLanDeviceDisplayName(device);
  const named = isLanDeviceNamed(device);

  return `
    <tr class="${device.online ? "" : "lan-table-row-offline"}" title="双击复制设备信息" data-lan-device="${escapeHtml(serializeLanDevice(device))}">
      <td>
        <span class="lan-host-cell">${getLanStatusDot(device)}<span class="${named ? "" : "lan-name-missing"}">${escapeHtml(name)}</span>${device.isNew ? '<span class="lan-new-tag">新</span>' : ""}</span>
      </td>
      <td>${escapeHtml(device.ip)}</td>
      <td class="lan-mac-cell ${mac.missing ? "lan-mac-missing" : ""}" title="${escapeHtml(mac.hint || mac.text)}">${escapeHtml(mac.text)}</td>
      <td>${getLanLatencyBadge(device)}</td>
      <td>${device.online ? '<span class="lan-status-text-online">在线</span>' : '<span class="lan-status-text-offline">离线</span>'}<span class="lan-source-inline muted-text">${escapeHtml(getLanSourceText(device))}</span></td>
      <td class="lan-open-ports-cell">${getLanDevicePortCellHtml(device, scanProgress)}</td>
      <td>${escapeHtml(device.discoveredAt ? formatDateTime(device.discoveredAt) : "—")}</td>
      <td class="lan-scan-actions">
        <button type="button" class="lan-scan-port-button" data-lan-ip="${escapeHtml(device.ip)}" data-lan-action="scan">
          ${isScanningThisIp ? "停止" : "扫描"}
        </button>
        ${scanProgressText ? `<span class="lan-scan-inline-progress">${escapeHtml(scanProgressText)}</span>` : ""}
        <button type="button" class="lan-scan-detail-button" data-lan-ip="${escapeHtml(device.ip)}" data-lan-action="ping">重测</button>
        <button type="button" class="lan-scan-detail-button" data-lan-ip="${escapeHtml(device.ip)}" data-lan-action="drawer">详情</button>
      </td>
    </tr>
  `;
}

function renderLanScan() {
  if (!elements.lanCardGrid || !elements.lanDeviceTableBody) {
    return;
  }

  const defaultLanRange = getDefaultLanRange(state.localIp);
  // 只在输入框为空时自动填默认网段。扫描过程中 renderLanScan 会被进度事件反复触发，
  // 不能用本机 IP 推导出的网段覆盖用户刚手动输入的扫描范围。
  if (
    state.lanScan.ipRange &&
    isIpRangeContainingIp(state.lanScan.ipRange, state.localIp) &&
    elements.lanIpRangeInput.value !== state.lanScan.ipRange
  ) {
    elements.lanIpRangeInput.value = state.lanScan.ipRange;
  } else if (!elements.lanIpRangeInput.value && state.localIp && state.localIp !== "未找到") {
    elements.lanIpRangeInput.value = defaultLanRange;
  }

  const devices = state.lanScan.devices;
  const filteredDevices = getFilteredLanDevices();

  const scanPercent = Math.min(100, Math.max(0, state.lanScan.percent || 0));
  elements.lanStartScanButton.disabled = state.lanScan.isScanning;
  elements.lanStartScanButton.textContent = state.lanScan.isScanning
    ? `扫描进度 ${scanPercent}%`
    : "开始扫描";
  elements.lanStopScanButton && (elements.lanStopScanButton.disabled = !state.lanScan.isScanning);
  const scanningCount = state.lanScan.portScanningIps.size;
  elements.lanPortScanButton.disabled = scanningCount > 0;
  elements.lanPortScanButton.textContent = scanningCount > 0 ? `扫描中 (${scanningCount})` : "扫描端口";
  elements.lanScanSummary.textContent = getLanScanSummaryText();

  if (elements.lanSortSelect && elements.lanSortSelect.value !== state.lanScan.sort) {
    elements.lanSortSelect.value = state.lanScan.sort;
  }

  elements.lanFilterTabs.querySelectorAll("[data-lan-filter]").forEach((button) => {
    button.classList.toggle("active", button.dataset.lanFilter === state.lanScan.filter);
  });
  elements.lanViewToggle?.querySelectorAll("[data-lan-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.lanView === state.lanScan.view);
  });

  const isTableView = state.lanScan.view === "table";
  elements.lanCardGrid.hidden = isTableView;
  elements.lanTableView.hidden = !isTableView;
  elements.lanEmptyState.hidden = filteredDevices.length > 0;

  if (elements.lanResultCount) {
    const filterText = state.lanScan.filter === "all" ? "全部" : "当前筛选";
    elements.lanResultCount.textContent = `显示 ${filteredDevices.length} / ${devices.length} 台设备（${filterText}${state.lanScan.search ? `，查找“${state.lanScan.search}”` : ""}）`;
  }

  if (isTableView) {
    elements.lanDeviceTableBody.innerHTML = filteredDevices.length
      ? filteredDevices.map((device) => getLanDeviceTableRowHtml(device)).join("")
      : '<tr class="lan-empty-row"><td colspan="8">没有符合条件的设备</td></tr>';
  } else {
    elements.lanCardGrid.innerHTML = filteredDevices
      .map((device) => getLanDeviceCardHtml(device))
      .join("");
  }

  // 详情抽屉跟随最新数据刷新，避免重测后抽屉里还是旧值。
  if (state.lanScan.detailIp) {
    renderLanDeviceDrawer();
  }
}

function getLanDevicePortCellHtml(device, scanProgress) {
  if (scanProgress) {
    const openPorts = normalizeLanOpenPortEntries(scanProgress.openPorts);
    return openPorts.length
      ? `<span class="lan-port-open-cell">${escapeHtml(formatLanOpenPorts(openPorts))}</span>`
      : '<span class="lan-port-scanning">扫描中</span>';
  }

  // 优先显示手动检测结果（含关闭端口状态）
  const checkedHtml = getLanCheckedPortHtml(device);
  if (checkedHtml) {
    return `<span class="lan-port-checked-cell" title="${escapeHtml(checkedHtml.replace(/<[^>]+>/g, ""))}">${checkedHtml}</span>`;
  }

  const openPorts = normalizeLanOpenPortEntries(device.openPorts);
  if (openPorts.length) {
    const openPortsText = formatLanOpenPorts(openPorts);
    return `<span class="lan-port-open-cell" title="${escapeHtml(openPortsText)}">${escapeHtml(openPortsText)}</span>`;
  }

  if (device.portStatus === "closed") {
    return '<span class="lan-port-closed-cell">未开放</span>';
  }

  return '<span class="lan-port-unscanned">未扫描</span>';
}

function formatLanOpenPorts(ports) {
  return normalizeLanOpenPortEntries(ports)
    .map((entry) => `${entry.port}/${entry.protocol}`)
    .join(", ");
}

// 返回手动检测端口的 HTML 片段：开放端口显示绿色，关闭端口显示灰色。
function getLanCheckedPortHtml(device) {
  const checked = state.lanScan.checkedPorts.get(device.ip);
  if (!checked || !checked.length) return "";

  // 合并：手动检测的端口 + 自动扫描发现的开放端口（去重）
  const existingPorts = new Set(normalizeLanOpenPortEntries(device.openPorts).map((p) => p.port));
  const allChecked = checked.map((r) => ({
    port: r.port,
    protocol: r.protocol || "TCP",
    isOpen: r.isOpen,
  }));
  // 加入自动扫描发现的端口（不在手动检测中的）
  const extras = normalizeLanOpenPortEntries(device.openPorts)
    .filter((p) => !checked.some((r) => r.port === p.port))
    .map((p) => ({ port: p.port, protocol: p.protocol, isOpen: true }));
  const merged = [...allChecked, ...extras];
  const openPills = merged.filter((r) => r.isOpen).map((r) => `<span class="lan-port-pill lan-port-pill-open">${r.port}/${r.protocol}</span>`);
  const closedPills = merged.filter((r) => !r.isOpen).map((r) => `<span class="lan-port-pill lan-port-pill-closed">${r.port}/${r.protocol}</span>`);
  return [...openPills, ...closedPills].join("");
}

function getLanScanSummaryText() {
  if (state.lanScan.isScanning) {
    return `正在扫描 ${state.lanScan.ipRange || "当前网段"}，进度 ${state.lanScan.completed}/${state.lanScan.total || "?"}。`;
  }

  if (state.lanScan.scannedAt) {
    return `${formatDateTime(state.lanScan.scannedAt)} 扫描 ${state.lanScan.ipRange || "当前网段"}，发现 ${state.lanScan.devices.length} 台设备。`;
  }

  return "输入 IP 段或 CIDR（例如 192.168.1.0/24）后开始扫描，结果会自动保存。";
}

// 查找：支持 IP、MAC（含无分隔符写法）、名称、厂商、类型和端口。
function getLanSearchTokens() {
  return state.lanScan.search
    .toLowerCase()
    .split(/[\s,，]+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

function lanDeviceMatchesSearch(device, tokens) {
  if (!tokens.length) {
    return true;
  }

  const macCompact = String(device.mac || "").replace(/[^0-9a-f]/gi, "").toLowerCase();
  const haystack = [
    device.ip,
    device.hostname,
    device.mac,
    device.vendor,
    device.type,
    getLanDeviceDisplayName(device),
    formatLanOpenPorts(device.openPorts || []),
    getLanSourceText(device),
  ].join(" ").toLowerCase();

  // 多个关键词之间是"与"关系，方便同时按 MAC 前缀 + 名称缩小范围。
  return tokens.every((token) => {
    const compactToken = token.replace(/[^0-9a-f]/gi, "");
    // 输入 a45e 或 a4:5e 都能命中 MAC，避免用户纠结分隔符写法。
    if (compactToken.length >= 4 && /^[0-9a-f]+$/.test(compactToken) && macCompact.includes(compactToken)) {
      return true;
    }
    return haystack.includes(token);
  });
}

function sortLanDevices(devices) {
  const [field, direction] = String(state.lanScan.sort || "ip-asc").split("-");
  const factor = direction === "desc" ? -1 : 1;

  const compareText = (left, right) => String(left || "").localeCompare(String(right || ""), "zh-CN", { numeric: true });
  // 空值排序：无论升序还是降序，缺少 MAC / 厂商的设备都固定排在最后，避免降序时把"无数据"顶到最前面。
  const compareOptionalText = (leftValue, rightValue, direction) => {
    const leftText = String(leftValue || "");
    const rightText = String(rightValue || "");
    if (!leftText && !rightText) return 0;
    if (!leftText) return 1;
    if (!rightText) return -1;
    return leftText.localeCompare(rightText, "zh-CN", { numeric: true }) * direction;
  };

  const sorted = [...devices];
  switch (field) {
    case "name":
      sorted.sort((left, right) => compareText(getLanDeviceDisplayName(left), getLanDeviceDisplayName(right)) * factor
        || (ipv4ToNumber(left.ip) - ipv4ToNumber(right.ip)));
      break;
    case "mac":
      sorted.sort((left, right) => compareOptionalText(left.mac, right.mac, factor)
        || (ipv4ToNumber(left.ip) - ipv4ToNumber(right.ip)));
      break;
    case "latency":
      sorted.sort((left, right) => {
        // 无延迟（禁 ICMP）和离线设备排在最后。
        const leftValue = left.online && left.latencyMs !== null ? left.latencyMs : Number.POSITIVE_INFINITY;
        const rightValue = right.online && right.latencyMs !== null ? right.latencyMs : Number.POSITIVE_INFINITY;
        return (leftValue - rightValue) * factor || (ipv4ToNumber(left.ip) - ipv4ToNumber(right.ip));
      });
      break;
    case "new":
      sorted.sort((left, right) => Number(right.isNew) - Number(left.isNew) || (ipv4ToNumber(left.ip) - ipv4ToNumber(right.ip)));
      break;
    case "status":
      sorted.sort((left, right) => Number(right.online) - Number(left.online) || (ipv4ToNumber(left.ip) - ipv4ToNumber(right.ip)));
      break;
    default:
      sorted.sort((left, right) => (ipv4ToNumber(left.ip) - ipv4ToNumber(right.ip)) * factor);
      break;
  }

  return sorted;
}

function getFilteredLanDevices() {
  const tokens = getLanSearchTokens();
  const filtered = state.lanScan.devices.filter((device) => {
    const matchesFilter =
      state.lanScan.filter === "all" ||
      (state.lanScan.filter === "online" && device.online) ||
      (state.lanScan.filter === "offline" && !device.online) ||
      (state.lanScan.filter === "new" && device.isNew) ||
      (state.lanScan.filter === "printer" && device.type === "打印机") ||
      (state.lanScan.filter === "camera" && device.type === "摄像头");

    if (!matchesFilter) {
      return false;
    }

    return lanDeviceMatchesSearch(device, tokens);
  });

  return sortLanDevices(filtered);
}

/**
 * 处理局域网单个IP的端口扫描
 * @param {string} ip - 要扫描的目标IP地址
 * @description 扫描指定IP的21-65535端口范围，TCP/UDP 都会检测并按协议区分
 *              每次并发扫描200个端口，实时更新进度显示
 */
async function handleLanSingleIpPortScan(ip) {
  // 端口范围：21 到 65535
  const startPort = 21;
  const endPort = 65535;
  const total = (endPort - startPort + 1) * LAN_PORT_SCAN_PROTOCOLS.length;

  // 注册到并发扫描集合
  startLanPortScan(ip, total);
  renderLanScan();

  const openPorts = [];

  try {
    // 并发扫描，每次并发 200 个端口
    const concurrency = 200;
    for (let port = startPort; port <= endPort; port += concurrency) {
      // 检查该IP是否被请求停止
      if (state.lanScan.portStopFlags.get(ip)) {
        state.lanScan.portStopFlags.set(ip, false);
        finishLanPortScan(ip);
        showToast(`${ip} 端口扫描已停止`);
        return;
      }

      const batch = [];
      for (let i = 0; i < concurrency && port + i <= endPort; i++) {
        batch.push(port + i);
      }

      const checks = batch.flatMap((p) => (
        LAN_PORT_SCAN_PROTOCOLS.map((protocol) => ({ port: p, protocol }))
      ));

      const results = await Promise.all(
        checks.map(async ({ port: p, protocol }) => {
          const isOpen = await checkPortOpen(ip, p, protocol);
          return { port: p, protocol, isOpen };
        })
      );

      results.forEach(({ port: p, protocol, isOpen }) => {
        if (isOpen) {
          openPorts.push(createLanOpenPortEntry(p, protocol));
        }
      });

      // 更新进度
      const scannedPorts = Math.min(port + concurrency - startPort, endPort - startPort + 1);
      const scanned = Math.min(scannedPorts * LAN_PORT_SCAN_PROTOCOLS.length, total);
      state.lanScan.portScanProgress.set(ip, {
        ip, scanned, total, openPorts: normalizeLanOpenPortEntries(openPorts),
      });
      updateLanCardPortScanProgress(ip, scanned, total);
    }

    // 更新设备信息
    const deviceIndex = state.lanScan.devices.findIndex(d => d.ip === ip);
    if (deviceIndex !== -1) {
      const normalizedOpenPorts = normalizeLanOpenPortEntries(openPorts);
      state.lanScan.devices[deviceIndex].openPorts = normalizedOpenPorts;
      state.lanScan.devices[deviceIndex].portStatus = normalizedOpenPorts.length > 0 ? "open" : "closed";
      state.lanScan.devices[deviceIndex].scanPort = normalizedOpenPorts.length > 0 ? formatLanOpenPorts(normalizedOpenPorts) : 0;
    }

    // 保存扫描结果到状态
    state.lanScan.currentScanIp = ip;
    state.lanScan.scannedPorts = normalizeLanOpenPortEntries(openPorts);
    finishLanPortScan(ip);

    // 跳转到端口扫描结果页面
    showLanPortScanPage(ip, state.lanScan.scannedPorts);

    if (state.lanScan.scannedPorts.length > 0) {
      showToast(`${ip} 扫描完成，发现 ${state.lanScan.scannedPorts.length} 个开放端口/协议`);
    } else {
      showToast(`${ip} 扫描完成，未发现开放端口`);
    }
  } catch (error) {
    finishLanPortScan(ip);
    showToast(error.message || "端口扫描失败", true);
  }
}

// ===== 局域网设备交互：卡片、详情抽屉、重测与导出 =====

// 卡片上的按钮优先响应，其余区域点击打开详情抽屉。
function handleLanDeviceCardClick(event) {
  const actionButton = event.target.closest("[data-lan-action]");
  if (actionButton) {
    handleLanDeviceTableClick(event);
    return;
  }

  const card = event.target.closest("[data-lan-card-ip]");
  if (card) {
    openLanDeviceDrawer(card.dataset.lanCardIp);
  }
}

// 卡片支持键盘操作：Enter 打开详情，Space 重测，符合列表项的可访问性习惯。
function handleLanDeviceCardKeydown(event) {
  const card = event.target.closest("[data-lan-card-ip]");
  if (!card) {
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    openLanDeviceDrawer(card.dataset.lanCardIp);
  } else if (event.key === " ") {
    event.preventDefault();
    handleLanHostRetest(card.dataset.lanCardIp);
  }
}

function getLanDevice(ip) {
  return state.lanScan.devices.find((device) => device.ip === ip) || null;
}

// 对单台设备重新探测一次，用后端结果刷新该设备状态。
async function handleLanHostRetest(ip) {
  if (state.lanScan.pingingIp) {
    showToast("正在重测其他设备，请稍候", true);
    return;
  }

  state.lanScan.pingingIp = ip;
  renderLanScan();

  try {
    const result = await window.mqttApi.pingLanHost(ip);
    const device = result?.device || getLanDevice(ip);
    if (result?.online && device) {
      showToast(`${ip} 在线${device.latencyMs === null ? "（端口响应）" : `，延迟 ${device.latencyMs} ms`}`);
    } else {
      showToast(`${ip} 未响应，已标记为离线`, true);
    }
  } catch (error) {
    showToast(error.message || "重测失败", true);
  } finally {
    state.lanScan.pingingIp = null;
    renderLanScan();
  }
}

function openLanDeviceDrawer(ip) {
  if (!getLanDevice(ip)) {
    return;
  }

  state.lanScan.detailIp = ip;
  elements.lanDeviceDrawer.hidden = false;
  renderLanDeviceDrawer();
}

function closeLanDeviceDrawer() {
  state.lanScan.detailIp = null;
  if (elements.lanDeviceDrawer) {
    elements.lanDeviceDrawer.hidden = true;
  }
}

function handleLanDrawerClick(event) {
  if (event.target.closest("[data-lan-drawer-close]") || event.target.closest("#lan-drawer-close")) {
    closeLanDeviceDrawer();
    return;
  }

  const actionButton = event.target.closest("[data-lan-action]");
  if (actionButton && actionButton.dataset.lanAction !== "drawer") {
    handleLanDeviceTableClick(event);
  }
}

// 抽屉里的端口检查表单：输入端口号后逐个试连，结果直接合并回设备。
async function handleLanDrawerSubmit(event) {
  event.preventDefault();
  const device = getLanDevice(state.lanScan.detailIp);
  if (!device) {
    return;
  }

  const input = elements.lanDrawerBody?.querySelector("#lan-drawer-port-input");
  const ports = String(input?.value || "")
    .split(/[\s,，]+/)
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isInteger(value) && value >= 1 && value <= 65535);

  if (!ports.length) {
    showToast("请输入有效端口号（1-65535）", true);
    return;
  }

  const uniquePorts = [...new Set(ports)].slice(0, 32);
  const button = elements.lanDrawerBody?.querySelector("#lan-drawer-port-check");
  if (button) {
    button.disabled = true;
    button.textContent = "检测中…";
  }

  try {
    const results = await Promise.all(uniquePorts.map(async (port) => ({
      port,
      protocol: "TCP",
      isOpen: await window.mqttApi.checkPortOpen(device.ip, port, "TCP"),
    })));

    const opened = results.filter((item) => item.isOpen).map((item) => createLanOpenPortEntry(item.port, item.protocol));
    const deviceIndex = state.lanScan.devices.findIndex((item) => item.ip === device.ip);
    if (deviceIndex >= 0) {
      const previous = normalizeLanOpenPortEntries(state.lanScan.devices[deviceIndex].openPorts);
      // 只覆盖本次检测的端口，保留之前扫出来的其它端口结果。
      state.lanScan.devices[deviceIndex].openPorts = normalizeLanOpenPortEntries([
        ...previous.filter((entry) => !uniquePorts.includes(entry.port)),
        ...opened,
      ]);
      state.lanScan.devices[deviceIndex].portStatus = opened.length ? "open" : state.lanScan.devices[deviceIndex].portStatus;
    }

    // 记录本次检测结果（所有检测过的端口，含关闭的），供卡片和列表显示。
    state.lanScan.checkedPorts.set(device.ip, results.map((r) => ({ port: r.port, protocol: r.protocol, isOpen: r.isOpen })));

    renderLanScan();
    if (deviceIndex >= 0) {
      renderLanDeviceDrawer();
    }
    showToast(opened.length
      ? `${device.ip} 开放 ${opened.map((entry) => entry.port).join(", ")}`
      : `${device.ip} 这些端口均未开放`, opened.length === 0);
  } catch (error) {
    showToast(error.message || "端口检测失败", true);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "检测端口";
    }
  }
}

function renderLanDeviceDrawer() {
  const device = getLanDevice(state.lanScan.detailIp);
  if (!device) {
    closeLanDeviceDrawer();
    return;
  }

  const name = getLanDeviceResolvedName(device) || "未命名设备";
  const mac = getLanMacText(device);
  const openPorts = normalizeLanOpenPortEntries(device.openPorts);
  elements.lanDrawerTitle.textContent = name;
  elements.lanDrawerSubtitle.textContent = `${device.ip}${device.vendor ? ` · ${device.vendor}` : ""}`;

  elements.lanDrawerBody.innerHTML = `
    <div class="lan-drawer-status">
      ${getLanStatusDot(device)}
      <span>${device.online ? "在线" : "离线"}</span>
      ${getLanLatencyBadge(device)}
      ${device.isNew ? '<span class="lan-new-tag">新设备</span>' : ""}
    </div>

    <dl class="lan-drawer-list">
      <div><dt>名称</dt><dd>${escapeHtml(name)}${device.nameSource ? `<span class="muted-text">（${escapeHtml(device.nameSource === "netbios" ? "NetBIOS" : device.nameSource === "dns" ? "DNS" : "系统")}）</span>` : ""}</dd></div>
      <div><dt>IP 地址</dt><dd class="lan-mono">${escapeHtml(device.ip)}</dd></div>
      <div><dt>MAC 地址</dt><dd class="lan-mono${mac.missing ? " lan-mac-missing" : ""}">${escapeHtml(mac.text)}</dd></div>
      ${mac.hint ? `<div><dt>说明</dt><dd class="muted-text">${escapeHtml(mac.hint)}</dd></div>` : ""}
      <div><dt>在线判定</dt><dd>${escapeHtml(getLanSourceText(device))}</dd></div>
      <div><dt>首次发现</dt><dd>${escapeHtml(device.discoveredAt ? formatDateTime(device.discoveredAt) : "—")}</dd></div>
      <div><dt>最近在线</dt><dd>${escapeHtml(device.lastSeen ? formatDateTime(device.lastSeen) : "—")}</dd></div>
    </dl>

    <section class="lan-drawer-section">
      <h4>开放端口</h4>
      <div class="lan-drawer-ports">
        ${openPorts.length
          ? openPorts.map((entry) => `<span class="lan-port-pill" title="${escapeHtml(getServiceName(entry.port))}">${entry.port}/${entry.protocol}<small>${escapeHtml(getServiceName(entry.port))}</small></span>`).join("")
          : '<span class="muted-text">设备发现阶段未命中常见端口，可点击“扫描端口”做全端口扫描。</span>'}
      </div>
    </section>

    <section class="lan-drawer-section">
      <h4>端口检查</h4>
      <form id="lan-drawer-port-form" class="lan-drawer-port-form">
        <input id="lan-drawer-port-input" type="text" placeholder="例如：80,443,1883,3389" />
        <button id="lan-drawer-port-check" class="secondary-button" type="submit">检测端口</button>
      </form>
    </section>

    <section class="lan-drawer-section">
      <h4>操作</h4>
      <div class="lan-drawer-actions">
        <button type="button" class="secondary-button" data-lan-action="ping" data-lan-ip="${escapeHtml(device.ip)}">重新探测</button>
        <button type="button" class="secondary-button" data-lan-action="scan" data-lan-ip="${escapeHtml(device.ip)}">全端口扫描</button>
        <button type="button" class="secondary-button" data-lan-action="copy" data-lan-ip="${escapeHtml(device.ip)}">复制信息</button>
        <button type="button" class="secondary-button" id="lan-drawer-open-port-page">查看端口页</button>
      </div>
    </section>
  `;

  elements.lanDrawerBody.querySelector("#lan-drawer-open-port-page")?.addEventListener("click", () => {
    const currentPorts = normalizeLanOpenPortEntries(device.openPorts);
    if (currentPorts.length) {
      closeLanDeviceDrawer();
      showLanPortScanPage(device.ip, currentPorts);
    } else {
      showToast("该设备暂无扫描结果，请先扫描端口", true);
    }
  });
}

// 导出当前筛选结果，列顺序对齐设备盘点习惯，便于和路由器 DHCP 列表对账。
async function handleLanExport() {
  const devices = getFilteredLanDevices();
  if (!devices.length) {
    showToast("没有可导出的设备", true);
    return;
  }

  const header = ["名称", "IP地址", "MAC地址", "状态", "延迟(ms)", "在线判定", "开放端口", "首次发现", "最近在线"];
  const rows = devices.map((device) => [
    getLanDeviceResolvedName(device) || "",
    device.ip,
    device.mac || "不可见",
    device.online ? "在线" : "离线",
    device.latencyMs === null ? "" : String(device.latencyMs),
    getLanSourceText(device),
    formatLanOpenPorts(device.openPorts || []),
    device.discoveredAt || "",
    device.lastSeen || "",
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  // 加 BOM，避免 Excel 打开中文列名乱码。
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `局域网设备_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast(`已导出 ${devices.length} 台设备`);
}

async function handleLanCopyAll() {
  const devices = getFilteredLanDevices();
  if (!devices.length) {
    showToast("没有可复制的设备", true);
    return;
  }

  const text = devices.map((device) => getLanDeviceClipboardText(device)).join("\r\n");
  await copyTextToClipboard(text);
  showToast(`已复制 ${devices.length} 台设备信息`);
}

function normalizeLanOpenPortEntries(openPorts) {
  if (!Array.isArray(openPorts)) {
    return [];
  }

  const seen = new Set();
  return openPorts
    .map((entry) => normalizeLanOpenPortEntry(entry))
    .filter(Boolean)
    .filter((entry) => {
      const key = `${entry.protocol}:${entry.port}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.port - b.port || a.protocol.localeCompare(b.protocol));
}

function normalizeLanOpenPortEntry(entry) {
  const port = typeof entry === "object" && entry !== null ? Number(entry.port) : Number(entry);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }

  return createLanOpenPortEntry(
    port,
    typeof entry === "object" && entry !== null ? entry.protocol : "TCP"
  );
}

function createLanOpenPortEntry(port, protocol = "TCP") {
  return {
    port: Number(port),
    // 旧版扫描只有端口号，兼容时按原来的 TCP 语义补齐协议。
    protocol: normalizeLanPortProtocol(protocol),
  };
}

function normalizeLanPortProtocol(protocol) {
  return /^UDP$/i.test(String(protocol || "")) ? "UDP" : "TCP";
}

// 常见端口号对应的服务名称
const WELL_KNOWN_PORTS = {
  21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP", 53: "DNS",
  67: "DHCP Server", 68: "DHCP Client", 69: "TFTP", 80: "HTTP",
  110: "POP3", 111: "RPC", 135: "MS RPC", 137: "NetBIOS", 138: "NetBIOS",
  139: "NetBIOS", 143: "IMAP", 161: "SNMP", 162: "SNMP Trap",
  389: "LDAP", 443: "HTTPS", 445: "SMB", 512: "Rexec", 513: "Rlogin",
  514: "Syslog", 515: "LPD", 548: "AFP", 554: "RTSP", 623: "IPMI",
  626: "Apple AS", 631: "IPP", 636: "LDAPS", 993: "IMAPS", 995: "POP3S",
  1080: "SOCKS", 1433: "MSSQL", 1434: "MSSQL Browser", 1521: "Oracle",
  1701: "L2TP", 1723: "PPTP", 1883: "MQTT", 1900: "UPnP", 2049: "NFS",
  2082: "cPanel", 2083: "cPanel SSL", 2086: "WHM", 2087: "WHM SSL",
  2222: "DirectAdmin", 3306: "MySQL", 3389: "RDP", 4440: "Roundup",
  4443: "HTTPS Alt", 5060: "SIP", 5222: "XMPP", 5432: "PostgreSQL",
  5555: "Android Debug", 5900: "VNC", 5901: "VNC-1", 6379: "Redis",
  6667: "IRC", 7001: "WebLogic", 8000: "HTTP Alt", 8008: "HTTP Alt",
  8080: "HTTP Proxy", 8081: "HTTP Alt", 8082: "HTTP Alt", 8083: "HTTP Alt",
  8088: "HTTP Alt", 8443: "HTTPS Alt", 8888: "HTTP Alt", 9000: "PHP-FPM",
  9090: "WebSM", 9200: "Elasticsearch", 9300: "Elasticsearch",
  27017: "MongoDB", 27018: "MongoDB Shard",
};

function getServiceName(port) {
  return WELL_KNOWN_PORTS[port] || "未知服务";
}

function showLanPortScanPage(ip, openPorts) {
  // 切换到端口扫描结果页面
  document.querySelectorAll(".tool-view").forEach((view) => {
    view.classList.remove("active");
  });
  const portScanView = document.querySelector('[data-tool-view="lan-port-scan"]');
  if (portScanView) {
    portScanView.classList.add("active");
  }

  // 更新状态
  state.lanScan.currentScanIp = ip;
  state.lanScan.scannedPorts = normalizeLanOpenPortEntries(openPorts);

  // 渲染端口扫描结果页面
  renderLanPortScan();
}

function handleLanPortScanBack() {
  // 返回设备列表页面
  document.querySelectorAll(".tool-view").forEach((view) => {
    view.classList.remove("active");
  });
  const lanView = document.querySelector('[data-tool-view="lan"]');
  if (lanView) {
    lanView.classList.add("active");
  }
}

function renderLanPortScan() {
  if (!elements.lanPortScanTableBody) {
    return;
  }

  const ip = state.lanScan.currentScanIp || "-";
  const openPorts = normalizeLanOpenPortEntries(state.lanScan.scannedPorts);
  const search = state.lanScan.portSearch.toLowerCase();

  // 更新统计信息
  elements.lanPortScanIp.textContent = ip;
  elements.lanPortScanOpenCount.textContent = String(openPorts.length);

  // 计算扫描进度（取当前IP的进度）
  const progress = getLanPortScanProgress(ip);
  if (progress) {
    const percent = Math.round((progress.scanned / progress.total) * 100);
    elements.lanPortScanProgress.textContent = `${percent}% (${progress.scanned}/${progress.total})`;
  } else {
    elements.lanPortScanProgress.textContent = "100%";
  }

  // 过滤端口列表
  const filteredPorts = openPorts.filter((entry) => {
    if (!search) return true;
    const serviceName = getServiceName(entry.port).toLowerCase();
    return String(entry.port).includes(search)
      || entry.protocol.toLowerCase().includes(search)
      || serviceName.includes(search);
  });

  // 渲染端口列表
  if (!filteredPorts.length) {
    elements.lanPortScanTableBody.innerHTML = '<tr class="lan-port-empty-row"><td colspan="4">暂无开放端口</td></tr>';
    return;
  }

  elements.lanPortScanTableBody.innerHTML = filteredPorts.map((entry) => {
    const serviceName = getServiceName(entry.port);
    return `
      <tr>
        <td><strong>${entry.port}</strong></td>
        <td class="lan-port-service-name">${escapeHtml(serviceName)}</td>
        <td class="lan-port-protocol">${escapeHtml(entry.protocol)}</td>
        <td class="lan-port-status-open">开放</td>
      </tr>
    `;
  }).join("");
}

function getDefaultLanRange(localIp) {
  const parts = String(localIp).split(".");
  if (parts.length !== 4) {
    return "";
  }

  return `${parts.slice(0, 3).join(".")}.1-${parts.slice(0, 3).join(".")}.254`;
}

function isIpRangeContainingIp(ipRange, ip) {
  const target = ipv4ToNumber(ip);
  if (target === null) {
    return false;
  }

  const range = parseIpRange(ipRange);
  return Boolean(range && target >= range.start && target <= range.end);
}

function parseIpRange(input) {
  const text = String(input || "").trim();
  const match = text.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*-\s*(?:(\d{1,3}(?:\.\d{1,3}){3})|(\d{1,3}))$/);
  if (!match) {
    return null;
  }

  const startIp = match[1];
  const endIp = match[2] || `${startIp.split(".").slice(0, 3).join(".")}.${match[3]}`;
  const start = ipv4ToNumber(startIp);
  const end = ipv4ToNumber(endIp);
  if (start === null || end === null || end < start) {
    return null;
  }

  return { start, end };
}

function ipv4ToNumber(ip) {
  const parts = String(ip).split(".").map((part) => Number.parseInt(part, 10));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) {
    return null;
  }

  return parts.reduce((total, part) => (total << 8) + part, 0) >>> 0;
}

function serializeLanDevice(device) {
  const openPortsText = formatLanOpenPorts(device.openPorts || []);
  return `${getLanDeviceDisplayName(device)} ${device.type} ${device.ip} ${device.mac || ""} ${openPortsText ? `开放端口 ${openPortsText}` : ""}`.trim();
}

function handleJsonFormatInput() {
  const rawText = jsonToolElements.rawInput.value.trim();
  if (!rawText) {
    state.formattedJsonText = "";
    renderJsonTreeEmpty();
    jsonToolElements.status.textContent = "左侧输入原始 JSON，右侧实时显示格式化结果。";
    return;
  }

  try {
    const parsed = JSON.parse(rawText);
    state.formattedJsonText = JSON.stringify(parsed, null, 2);
    jsonToolElements.treeOutput.innerHTML = renderJsonTreeNode(parsed, "");
    jsonToolElements.status.textContent = "格式化成功，可以点击右上角导出。";
  } catch (error) {
    // 输入不合法时清空右侧，避免导出到上一份已经过期的格式化结果。
    state.formattedJsonText = "";
    renderJsonTreeEmpty();
    jsonToolElements.status.textContent = `JSON 解析失败：${error.message}`;
  }
}

function handleJsonTreeClick(event) {
  const toggleButton = event.target.closest(".json-tree-toggle");
  if (!toggleButton) {
    return;
  }

  const node = toggleButton.closest(".json-tree-node");
  if (!node) {
    return;
  }

  const isCollapsed = node.classList.toggle("collapsed");
  toggleButton.textContent = isCollapsed ? "▶" : "▼";
  toggleButton.setAttribute("aria-label", isCollapsed ? "展开节点" : "折叠节点");
  toggleButton.setAttribute("aria-expanded", String(!isCollapsed));
}

function handleJsonExport() {
  const formattedText = state.formattedJsonText;
  if (!formattedText.trim()) {
    showToast("没有可导出的格式化 JSON", true);
    return;
  }

  try {
    // 导出前再次校验右侧内容，防止复制或未来改动让无效文本被保存成 JSON 文件。
    JSON.parse(formattedText);
  } catch (error) {
    showToast("格式化结果不是有效 JSON，无法导出", true);
    return;
  }

  const blob = new Blob([formattedText], { type: "application/json;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = createJsonExportFileName();
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(downloadUrl);
  showToast("JSON 已导出");
}

async function handleJsonCopy() {
  if (!state.formattedJsonText.trim()) {
    showToast("没有可复制的格式化 JSON", true);
    return;
  }

  try {
    await copyTextToClipboard(state.formattedJsonText);
    showToast("JSON 已复制");
  } catch (error) {
    showToast("复制失败，请手动选择内容", true);
  }
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  // Electron 的 file 页面在部分配置下可能没有 navigator.clipboard，保留旧 API 兜底。
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "readonly");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    document.execCommand("copy");
  } finally {
    textarea.remove();
  }
}

function createJsonExportFileName() {
  const timestamp = new Date()
    .toISOString()
    .replaceAll(":", "-")
    .replace(/\.\d{3}Z$/, "");

  return `formatted-json-${timestamp}.json`;
}

function renderJsonTreeEmpty() {
  jsonToolElements.treeOutput.innerHTML = '<div class="json-tree-empty">暂无格式化结果</div>';
}

function renderJsonTreeNode(value, keyText = "", trailingComma = false) {
  if (Array.isArray(value)) {
    return renderJsonTreeContainer(value, keyText, "[", "]", trailingComma);
  }

  if (value && typeof value === "object") {
    return renderJsonTreeContainer(value, keyText, "{", "}", trailingComma);
  }

  return `<div class="json-tree-row"><span class="json-tree-spacer"></span>${renderJsonTreeKey(keyText)}${renderJsonPrimitive(value)}${trailingComma ? "," : ""}</div>`;
}

function renderJsonTreeContainer(value, keyText, openToken, closeToken, trailingComma) {
  const entries = Array.isArray(value)
    ? value.map((item, index) => [String(index), item])
    : Object.entries(value);

  const childrenHtml = entries.map((entry, index) => {
    const [childKey, childValue] = entry;
    const childKeyText = Array.isArray(value) ? "" : childKey;
    return renderJsonTreeNode(childValue, childKeyText, index < entries.length - 1);
  }).join("");

  return [
    '<div class="json-tree-node">',
    '<div class="json-tree-row">',
    '<button type="button" class="json-tree-toggle" aria-label="折叠节点" aria-expanded="true">▼</button>',
    renderJsonTreeKey(keyText),
    `<span>${openToken}</span>`,
    `<span class="json-tree-collapsed-close">${closeToken}${trailingComma ? "," : ""}</span>`,
    "</div>",
    `<div class="json-tree-children">${childrenHtml}</div>`,
    `<div class="json-tree-close">${closeToken}${trailingComma ? "," : ""}</div>`,
    "</div>",
  ].join("");
}

function renderJsonTreeKey(keyText) {
  if (!keyText) {
    return "";
  }

  return `<span class="json-tree-key">"${escapeHtml(keyText)}"</span><span>: </span>`;
}

function renderJsonPrimitive(value) {
  if (typeof value === "string") {
    return `<span class="json-tree-string">"${escapeHtml(value)}"</span>`;
  }

  if (typeof value === "number") {
    return `<span class="json-tree-number">${escapeHtml(String(value))}</span>`;
  }

  if (typeof value === "boolean") {
    return `<span class="json-tree-boolean">${value}</span>`;
  }

  return '<span class="json-tree-null">null</span>';
}

// 进制转换工具函数
function handleDecimalToHex() {
  const input = converterElements.decimalInput.value.trim();
  if (!input) {
    showToast("请输入 10 进制数", true);
    return;
  }

  try {
    // 支持空格分隔的多个字节
    const decimalBytes = input.split(/\s+/).filter(Boolean);
    const hexBytes = decimalBytes.map((decimal) => {
      const num = Number.parseInt(decimal, 10);
      if (Number.isNaN(num)) {
        throw new Error(`无效的 10 进制数：${decimal}`);
      }
      if (num < 0 || num > 255) {
        throw new Error(`数值超出字节范围 (0-255): ${decimal}`);
      }
      return "0x" + num.toString(16).toUpperCase().padStart(2, "0");
    });

    converterElements.hexOutput.value = hexBytes.join(" ");
    showToast("转换成功");
  } catch (error) {
    converterElements.hexOutput.value = "";
    showToast(error.message || "转换失败", true);
  }
}

function handleHexToDecimal() {
  const input = converterElements.hexInput.value.trim();
  if (!input) {
    showToast("请输入 16 进制数", true);
    return;
  }

  try {
    // 支持空格分隔的多个字节
    const hexBytes = input.split(/\s+/).filter(Boolean);
    const decimalBytes = hexBytes.map((hex) => {
      // 移除可能的前缀 0x 或 0X
      const cleanHex = hex.replace(/^0x/i, "");
      const num = Number.parseInt(cleanHex, 16);
      if (Number.isNaN(num)) {
        throw new Error(`无效的 16 进制数：${hex}`);
      }
      if (num < 0 || num > 255) {
        throw new Error(`数值超出字节范围 (0-255): ${hex}`);
      }
      return String(num);
    });

    converterElements.decimalOutput.value = decimalBytes.join(" ");
    showToast("转换成功");
  } catch (error) {
    converterElements.decimalOutput.value = "";
    showToast(error.message || "转换失败", true);
  }
}

// XOR 校验计算函数
function handleCalcXOR() {
  const input = converterElements.xorHexInput.value.trim();
  if (!input) {
    showToast("请输入 16 进制字节数组", true);
    return;
  }

  try {
    // 处理输入：支持空格分隔或连续输入
    // 先尝试按空格分隔
    let hexBytes = input.split(/\s+/).filter(Boolean);

    // 如果没有空格，且长度是偶数，则按每两个字符分割
    if (hexBytes.length === 1 && hexBytes[0].length % 2 === 0) {
      const continuousHex = hexBytes[0];
      hexBytes = [];
      for (let i = 0; i < continuousHex.length; i += 2) {
        hexBytes.push(continuousHex.substring(i, i + 2));
      }
    }

    // 逐字节异或计算
    let xorResult = 0;
    for (const hex of hexBytes) {
      const cleanHex = hex.replace(/^0x/i, "");
      const num = Number.parseInt(cleanHex, 16);
      if (Number.isNaN(num)) {
        throw new Error(`无效的 16 进制数：${hex}`);
      }
      if (num < 0 || num > 255) {
        throw new Error(`数值超出字节范围 (0-255): ${hex}`);
      }
      xorResult ^= num; // 逐字节异或
    }

    // 显示结果（16 进制和 10 进制）
    const hexResult = xorResult.toString(16).toUpperCase().padStart(2, "0");
    const decimalResult = String(xorResult);
    converterElements.xorResultOutput.value = `16 进制：${hexResult}\n10 进制：${decimalResult}`;
    showToast(`XOR 校验计算成功：0x${hexResult}`);
  } catch (error) {
    converterElements.xorResultOutput.value = "";
    showToast(error.message || "XOR 计算失败", true);
  }
}

// 文本转 ASCII 码
function handleTextToAscii() {
  const input = converterElements.asciiTextInput.value;
  if (!input) {
    showToast("请输入文本内容", true);
    return;
  }

  try {
    // 将每个字符转换为 ASCII 码（Unicode 码点）
    const asciiCodes = [];
    for (const char of input) {
      asciiCodes.push(String(char.charCodeAt(0)));
    }
    converterElements.asciiCodeOutput.value = asciiCodes.join(" ");
    showToast("转换成功");
  } catch (error) {
    converterElements.asciiCodeOutput.value = "";
    showToast(error.message || "转换失败", true);
  }
}

// ASCII 码转文本
function handleAsciiToText() {
  const input = converterElements.asciiCodeInput.value.trim();
  if (!input) {
    showToast("请输入 ASCII 码", true);
    return;
  }

  try {
    // 支持空格分隔的多个 ASCII 码
    const asciiBytes = input.split(/\s+/).filter(Boolean);
    const text = asciiBytes.map((code) => {
      const num = Number.parseInt(code, 10);
      if (Number.isNaN(num)) {
        throw new Error(`无效的 ASCII 码：${code}`);
      }
      if (num < 0 || num > 65535) {
        throw new Error(`数值超出有效范围 (0-65535): ${code}`);
      }
      return String.fromCharCode(num);
    }).join("");

    converterElements.asciiTextOutput.value = text;
    showToast("转换成功");
  } catch (error) {
    converterElements.asciiTextOutput.value = "";
    showToast(error.message || "转换失败", true);
  }
}

// 当前网络连接功能
function getNetworkConnectionByIndex(index) {
  const numericIndex = Number.parseInt(index, 10);
  if (!Number.isInteger(numericIndex) || numericIndex < 0) {
    return null;
  }

  return state.networkConnectionsData[numericIndex] || null;
}

function clampContextMenuPosition(menu, clientX, clientY) {
  const margin = 8;
  const rect = menu.getBoundingClientRect();
  const left = Math.min(clientX, window.innerWidth - rect.width - margin);
  const top = Math.min(clientY, window.innerHeight - rect.height - margin);

  menu.style.left = `${Math.max(margin, left)}px`;
  menu.style.top = `${Math.max(margin, top)}px`;
}

function handleNetworkConnectionContextMenu(event) {
  const row = event.target.closest("tr[data-network-connection-index]");

  event.preventDefault();
  event.stopPropagation();
  closeNetworkConnectionContextMenu();

  const connection = row ? getNetworkConnectionByIndex(row.dataset.networkConnectionIndex) : null;
  const canLocateFile = Boolean(connection?.processCommand || connection?.executablePath);

  const menu = document.createElement("div");
  menu.className = "network-context-menu";
  menu.innerHTML = `
    <button type="button" data-action="locate-file" ${canLocateFile ? "" : "disabled"}>定位文件</button>
    <button type="button" data-action="refresh">立即刷新</button>
  `;

  menu.addEventListener("click", async (clickEvent) => {
    const button = clickEvent.target.closest("button[data-action]");
    if (!button) return;

    clickEvent.preventDefault();
    clickEvent.stopPropagation();
    const action = button.dataset.action;
    closeNetworkConnectionContextMenu();

    if (action === "locate-file") {
      await locateNetworkConnectionFile(connection);
      return;
    }

    if (action === "refresh") {
      await handleRefreshNetworkConnections();
    }
  });

  document.body.appendChild(menu);
  networkConnectionContextMenu = menu;
  clampContextMenuPosition(menu, event.clientX, event.clientY);
}

async function locateNetworkConnectionFile(connection) {
  const processCommand = connection?.processCommand || "";
  const executablePath = connection?.executablePath || "";

  if (!processCommand && !executablePath) {
    showToast("当前连接没有可定位的执行命令", true);
    return;
  }

  try {
    const result = await window.mqttApi.locateNetworkProcessFile?.({
      processCommand,
      executablePath,
    });

    if (!result?.ok) {
      showToast(result?.message || "定位文件失败", true);
      return;
    }

    showToast("已打开文件所在位置");
  } catch (error) {
    showToast(error.message || "定位文件失败", true);
  }
}

function handleNetworkConnectionHeaderSort(event) {
  const header = event.target.closest("th[data-sort-key]");
  if (!header) {
    return;
  }

  const sortKey = header.dataset.sortKey || "";
  if (!sortKey) {
    return;
  }

  if (state.networkConnectionSortKey === sortKey) {
    state.networkConnectionSortDirection = state.networkConnectionSortDirection === "asc" ? "desc" : "asc";
  } else {
    state.networkConnectionSortKey = sortKey;
    state.networkConnectionSortDirection = "asc";
  }

  renderNetworkConnection();
}

async function handleRefreshNetworkConnections() {
  if (!elements.refreshNetworkConnectionsButton) {
    return;
  }
  if (state.isNetworkConnectionsLoading) {
    return;
  }

  try {
    state.isNetworkConnectionsLoading = true;
    closeNetworkConnectionContextMenu();
    elements.refreshNetworkConnectionsButton.disabled = true;
    elements.refreshNetworkConnectionsButton.textContent = "加载中...";
    renderNetworkConnection();

    const networkInfo = await window.mqttApi.getNetworkConnections();
    state.networkConnectionsData = networkInfo.connections || [];
    state.networkRefreshCountdownValue = NETWORK_AUTO_REFRESH_SECONDS;
    renderNetworkConnection();
  } catch (error) {
    showToast(error.message || "获取网络连接信息失败", true);
  } finally {
    state.isNetworkConnectionsLoading = false;
    if (elements.refreshNetworkConnectionsButton) {
      elements.refreshNetworkConnectionsButton.disabled = false;
      elements.refreshNetworkConnectionsButton.textContent = "刷新连接";
    }
    renderNetworkConnection();
  }
}

function handleNetworkAutoRefreshToggle() {
  syncNetworkAutoRefreshTimer();
  renderNetworkConnection();
}

function startNetworkAutoRefresh() {
  if (state.networkAutoRefreshTimer) {
    renderNetworkConnection();
    return;
  }

  // 复选框默认勾选时也需要初始化倒计时，否则只有手动切换后才会开始刷新。
  stopNetworkAutoRefresh();
  state.networkRefreshCountdownValue = NETWORK_AUTO_REFRESH_SECONDS;

  state.networkAutoRefreshTimer = setInterval(() => {
    state.networkRefreshCountdownValue--;
    if (state.networkRefreshCountdownValue <= 0) {
      state.networkRefreshCountdownValue = NETWORK_AUTO_REFRESH_SECONDS;
      handleRefreshNetworkConnections();
    }
    renderNetworkConnection();
  }, 1000);
  renderNetworkConnection();
}

function syncNetworkAutoRefreshTimer() {
  const shouldAutoRefresh = state.activeTool === "network-connection"
    && Boolean(elements.networkAutoRefreshCheckbox?.checked);

  if (shouldAutoRefresh) {
    startNetworkAutoRefresh();
    return;
  }

  stopNetworkAutoRefresh();
}

function stopNetworkAutoRefresh() {
  if (state.networkAutoRefreshTimer) {
    clearInterval(state.networkAutoRefreshTimer);
    state.networkAutoRefreshTimer = null;
  }
  if (elements.networkRefreshCountdown) {
    elements.networkRefreshCountdown.textContent = "";
  }
}

function updateNetworkConnectionSortHeaders() {
  const table = elements.networkConnectionsTableBody?.closest("table");
  if (!table) {
    return;
  }

  table.querySelectorAll("th[data-sort-key]").forEach((header) => {
    const isActive = header.dataset.sortKey === state.networkConnectionSortKey;
    header.classList.toggle("sorted", isActive);
    header.classList.toggle("sorted-desc", isActive && state.networkConnectionSortDirection === "desc");
    header.setAttribute("aria-sort", isActive
      ? (state.networkConnectionSortDirection === "desc" ? "descending" : "ascending")
      : "none");
  });
}

function getNetworkConnectionSortValue(conn, sortKey) {
  if (sortKey === "processName") {
    return `${conn.processName || ""} ${conn.pid || ""}`.trim();
  }

  return String(conn[sortKey] || "");
}

function sortNetworkConnections(connections) {
  const sortKey = state.networkConnectionSortKey;
  if (!sortKey) {
    return connections;
  }

  const direction = state.networkConnectionSortDirection === "desc" ? -1 : 1;
  return [...connections].sort((left, right) => {
    const leftValue = getNetworkConnectionSortValue(left.conn, sortKey);
    const rightValue = getNetworkConnectionSortValue(right.conn, sortKey);
    return leftValue.localeCompare(rightValue, "zh-CN", { numeric: true, sensitivity: "base" }) * direction;
  });
}

function renderNetworkConnection() {
  // 更新倒计时显示
  if (elements.networkRefreshCountdown) {
    if (state.networkAutoRefreshTimer) {
      elements.networkRefreshCountdown.textContent = `(${state.networkRefreshCountdownValue}s)`;
    } else {
      elements.networkRefreshCountdown.textContent = "";
    }
  }

  // 过滤和渲染连接列表
  if (!elements.networkConnectionsTableBody) {
    return;
  }

  updateNetworkConnectionSortHeaders();

  if (state.isNetworkConnectionsLoading) {
    elements.networkConnectionsTableBody.innerHTML = `
      <tr>
        <td colspan="5">
          <div class="network-loading-cell">
            <span class="network-loading-spinner" aria-hidden="true"></span>
            <span>正在加载网络连接...</span>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  let connections = (state.networkConnectionsData || []).map((conn, index) => ({ conn, index }));

  // 搜索过滤
  if (state.networkConnectionSearchText) {
    const keyword = state.networkConnectionSearchText.toLowerCase();
    connections = connections.filter(({ conn }) => {
      return (conn.processName || "").toLowerCase().includes(keyword);
    });
  }

  connections = sortNetworkConnections(connections);

  if (connections.length === 0) {
    const emptyText = state.networkConnectionsData.length === 0
      ? '点击"刷新连接"获取当前网络连接信息'
      : "没有匹配的连接";
    elements.networkConnectionsTableBody.innerHTML = `<tr><td colspan="7">${emptyText}</td></tr>`;
    return;
  }

  elements.networkConnectionsTableBody.innerHTML = connections
    .map(({ conn, index }) => {
      const processCommand = conn.processCommand || "-";
      return `
        <tr data-network-connection-index="${index}">
          <td>${escapeHtml(conn.protocol || "-")}</td>
          <td>${conn.iconPath ? `<img src="${escapeHtml(conn.iconPath)}" alt="" style="width: 16px; height: 16px;" />` : '-'}</td>
          <td>${escapeHtml(conn.localAddress || "-")}</td>
          <td>${escapeHtml(conn.remoteAddress || "-")}</td>
          <td>${escapeHtml(conn.ipLocation || "-")}</td>
          <td>${escapeHtml(conn.processName || "-")} (PID: ${escapeHtml(conn.pid || "-")})</td>
          <td title="${escapeHtml(processCommand)}">${escapeHtml(processCommand)}</td>
        </tr>
      `;
    })
    .join("");
}

bootstrap().catch((error) => {
  showToast(error.message || "应用初始化失败", true);
  window.mqttApi.notifyRendererReady?.();
});
