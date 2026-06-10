param(
    [string]$SourceIcon = "build-assets/app.ico",
    [string]$OutputIcon = "build-assets/app-icon.ico"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

function Get-SourceImage {
    param(
        [string]$Path
    )

    try {
        # 优先走 Image.FromFile。
        # 一些 ICO 文件（尤其是包含 PNG 压缩帧或多尺寸帧的 ICO）在 Icon(Stream) 上会抛出
        # “操作成功完成” 这种误导性异常，但 GDI+ 直接按图片解码通常更稳定。
        return [System.Drawing.Image]::FromFile($Path)
    }
    catch {
        $extension = [System.IO.Path]::GetExtension($Path)
        if (-not ($extension -and $extension.Equals(".ico", [System.StringComparison]::OrdinalIgnoreCase))) {
            throw
        }

        # 兼容少数无法被 Image.FromFile 直接识别、但仍可作为 Icon 载入的旧格式 ICO。
        $iconStream = [System.IO.File]::OpenRead($Path)
        try {
            $icon = New-Object System.Drawing.Icon($iconStream)
            try {
                return $icon.ToBitmap()
            }
            finally {
                $icon.Dispose()
            }
        }
        catch {
            throw "无法读取源图标文件 '$Path'。Image.FromFile 和 Icon(Stream) 都失败了，请检查该 ICO 是否损坏，或先转换成 PNG 再重试。原始错误: $($_.Exception.Message)"
        }
        finally {
            $iconStream.Dispose()
        }
    }
}

function Copy-IcoFile {
    param(
        [string]$SourcePath,
        [string]$DestinationPath
    )

    $outputDirectory = Split-Path -Parent $DestinationPath
    if ($outputDirectory -and -not (Test-Path -LiteralPath $outputDirectory)) {
        New-Item -ItemType Directory -Path $outputDirectory | Out-Null
    }

    [System.IO.File]::Copy($SourcePath, $DestinationPath, $true)
}

function New-ResizedBitmap {
    param(
        [System.Drawing.Image]$SourceImage,
        [int]$Size
    )

    $bitmap = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)

    try {
        # 从旧图标放大时统一使用高质量缩放，尽量减轻桌面和安装器里的锯齿。
        $graphics.Clear([System.Drawing.Color]::Transparent)
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.DrawImage($SourceImage, 0, 0, $Size, $Size)
    }
    finally {
        $graphics.Dispose()
    }

    return $bitmap
}

function Convert-BitmapToIcoImageBytes {
    param(
        [System.Drawing.Bitmap]$Bitmap
    )

    $width = $Bitmap.Width
    $height = $Bitmap.Height
    $maskStride = [int]([Math]::Ceiling($width / 32.0) * 4)
    $maskBytes = New-Object byte[] ($maskStride * $height)
    $pixelBytes = New-Object byte[] ($width * $height * 4)

    $offset = 0
    for ($y = $height - 1; $y -ge 0; $y--) {
        for ($x = 0; $x -lt $width; $x++) {
            $pixel = $Bitmap.GetPixel($x, $y)
            $pixelBytes[$offset++] = $pixel.B
            $pixelBytes[$offset++] = $pixel.G
            $pixelBytes[$offset++] = $pixel.R
            $pixelBytes[$offset++] = $pixel.A
        }
    }

    $stream = New-Object System.IO.MemoryStream
    $writer = New-Object System.IO.BinaryWriter($stream)

    try {
        # ICO 内部存的是 DIB 数据，不是完整 BMP 文件头，这里手工组装 header。
        $writer.Write([int]40)
        $writer.Write([int]$width)
        $writer.Write([int]($height * 2))
        $writer.Write([Int16]1)
        $writer.Write([Int16]32)
        $writer.Write([int]0)
        $writer.Write([int]$pixelBytes.Length)
        $writer.Write([int]0)
        $writer.Write([int]0)
        $writer.Write([int]0)
        $writer.Write([int]0)
        $writer.Write($pixelBytes)
        $writer.Write($maskBytes)
        $writer.Flush()
        return $stream.ToArray()
    }
    finally {
        $writer.Dispose()
        $stream.Dispose()
    }
}

function Write-IcoFile {
    param(
        [System.Collections.Generic.List[System.Drawing.Bitmap]]$Bitmaps,
        [string]$Path
    )

    $images = New-Object 'System.Collections.Generic.List[byte[]]'
    foreach ($bitmap in $Bitmaps) {
        $images.Add((Convert-BitmapToIcoImageBytes -Bitmap $bitmap))
    }

    $directorySize = 6 + ($images.Count * 16)
    $imageOffset = $directorySize
    $outputDirectory = Split-Path -Parent $Path

    if ($outputDirectory -and -not (Test-Path -LiteralPath $outputDirectory)) {
        New-Item -ItemType Directory -Path $outputDirectory | Out-Null
    }

    $fileStream = [System.IO.File]::Open($Path, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write)
    $writer = New-Object System.IO.BinaryWriter($fileStream)

    try {
        $writer.Write([Int16]0)
        $writer.Write([Int16]1)
        $writer.Write([Int16]$images.Count)

        for ($index = 0; $index -lt $Bitmaps.Count; $index++) {
            $bitmap = $Bitmaps[$index]
            $imageBytes = $images[$index]

            $iconWidth = if ($bitmap.Width -ge 256) { 0 } else { $bitmap.Width }
            $iconHeight = if ($bitmap.Height -ge 256) { 0 } else { $bitmap.Height }

            $writer.Write([byte]$iconWidth)
            $writer.Write([byte]$iconHeight)
            $writer.Write([byte]0)
            $writer.Write([byte]0)
            $writer.Write([Int16]1)
            $writer.Write([Int16]32)
            $writer.Write([int]$imageBytes.Length)
            $writer.Write([int]$imageOffset)

            $imageOffset += $imageBytes.Length
        }

        foreach ($imageBytes in $images) {
            $writer.Write($imageBytes)
        }

        $writer.Flush()
    }
    finally {
        $writer.Dispose()
        $fileStream.Dispose()
    }
}

$sourcePath = Resolve-Path -LiteralPath $SourceIcon
$outputPath = Join-Path -Path (Get-Location) -ChildPath $OutputIcon
$sizes = 16, 24, 32, 48, 64, 128, 256
$bitmaps = New-Object 'System.Collections.Generic.List[System.Drawing.Bitmap]'
$sourceExtension = [System.IO.Path]::GetExtension($sourcePath)

if ($sourceExtension -and $sourceExtension.Equals(".ico", [System.StringComparison]::OrdinalIgnoreCase)) {
    # 源文件本身已经是 Windows ICO 时，直接复制最稳妥。
    # 这样可以避开 System.Drawing 在部分 ICO（尤其含 PNG 帧）上的解码兼容性问题。
    Copy-IcoFile -SourcePath $sourcePath -DestinationPath $outputPath
    Write-Host "Generated Windows build icon: $outputPath"
    return
}

try {
    $image = Get-SourceImage -Path $sourcePath

    try {
        if ($null -eq $image) {
            throw "Get-SourceImage returned null for '$sourcePath'."
        }

        foreach ($size in $sizes) {
            $bitmaps.Add((New-ResizedBitmap -SourceImage $image -Size $size))
        }

        Write-IcoFile -Bitmaps $bitmaps -Path $outputPath
    }
    finally {
        if ($null -ne $image) {
            $image.Dispose()
        }
    }
}
finally {
    foreach ($bitmap in $bitmaps) {
        $bitmap.Dispose()
    }
}

Write-Host "Generated Windows build icon: $outputPath"
