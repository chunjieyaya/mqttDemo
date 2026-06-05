$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ClientDir = Join-Path $RootDir "Client"
$PackageJson = Join-Path $ClientDir "package.json"
$TmpConfig = Join-Path $env:TEMP "mqtt-demo-electron-builder-unsigned.json"
$IconScript = Join-Path $ClientDir "scripts\\Generate-BuildIcon.ps1"

if (-not (Test-Path $PackageJson)) {
  throw "package.json not found: $PackageJson"
}

Push-Location $ClientDir
try {
  if (-not (Test-Path $IconScript)) {
    throw "icon build script not found: $IconScript"
  }

  & powershell -ExecutionPolicy Bypass -File $IconScript

  # The project config references mqtttest.pfx, but the certificate is not in this repo.
  # Generate a temporary unsigned config to avoid failing at the signing step.
  # 这里保留 signAndEditExecutable=false 来跳过 electron-builder 内置的签名/资源编辑链路。
  # 当前机器解压内置 winCodeSign 时会因为符号链接权限失败；应用 exe 图标改由 afterPack
  # 里的 scripts/Apply-WindowsIcon.js 使用独立 rcedit 写入。
  node -e "const fs=require('fs'); const pkg=require('./package.json'); const config={...pkg.build, win:{...pkg.build.win, signAndEditExecutable:false, signtoolOptions:null}}; fs.writeFileSync(process.argv[1], JSON.stringify(config, null, 2));" $TmpConfig

  # Use mirrors for Electron and electron-builder binaries to reduce GitHub timeout failures.
  $env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
  $env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
  $env:CSC_IDENTITY_AUTO_DISCOVERY = "false"

  npx electron-builder --win --x64 --config $TmpConfig
}
finally {
  Pop-Location
}
