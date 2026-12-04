Add-Type -AssemblyName System.Drawing

$spriteDirectory = Join-Path (Split-Path -Parent $PSScriptRoot) 'assets\sprites'

# The supplied T-72 sheet has a checkerboard baked into its pixels. Remove
# those pale neutral tiles globally, including checker cells inside gaps.
$tankFiles = Get-ChildItem -LiteralPath $spriteDirectory -Filter 'enemy_tank_*.png' |
    Where-Object { $_.Name -match '^enemy_tank_(idle|move|fire|hit|death|mg)_\d+\.png$' }
foreach ($file in $tankFiles) {
    $bitmap = [System.Drawing.Bitmap]::FromFile($file.FullName)
    try {
        for ($y = 0; $y -lt $bitmap.Height; $y++) {
            for ($x = 0; $x -lt $bitmap.Width; $x++) {
                $color = $bitmap.GetPixel($x, $y)
                $spread = [Math]::Max([Math]::Max($color.R, $color.G), $color.B) -
                    [Math]::Min([Math]::Min($color.R, $color.G), $color.B)
                if ($color.R -ge 190 -and $color.G -ge 190 -and $color.B -ge 190 -and $spread -le 24) {
                    $bitmap.SetPixel($x, $y, [System.Drawing.Color]::Transparent)
                }
            }
        }
        $tempPath = "$($file.FullName).clean.png"
        $bitmap.Save($tempPath, [System.Drawing.Imaging.ImageFormat]::Png)
    }
    finally {
        $bitmap.Dispose()
    }
    Move-Item -LiteralPath $tempPath -Destination $file.FullName -Force
}

# Shield walk crops contained a second, unrelated ground mark below the boots.
# Clip every frame to the shared character area and put it on a fixed canvas.
foreach ($frame in 1..5) {
    $path = Join-Path $spriteDirectory "enemy_shield_walk_$frame.png"
    $source = [System.Drawing.Bitmap]::FromFile($path)
    try {
        $canvas = [System.Drawing.Bitmap]::new(90, 100, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $graphics = [System.Drawing.Graphics]::FromImage($canvas)
        try {
            $graphics.Clear([System.Drawing.Color]::Transparent)
            $cropHeight = [Math]::Min(96, $source.Height)
            $destinationX = [int][Math]::Floor((90 - $source.Width) / 2)
            $sourceRect = [System.Drawing.Rectangle]::new(0, 0, $source.Width, $cropHeight)
            $destinationRect = [System.Drawing.Rectangle]::new($destinationX, 0, $source.Width, $cropHeight)
            $graphics.DrawImage($source, $destinationRect, $sourceRect, [System.Drawing.GraphicsUnit]::Pixel)
            $tempPath = "$path.clean.png"
            $canvas.Save($tempPath, [System.Drawing.Imaging.ImageFormat]::Png)
        }
        finally {
            $graphics.Dispose()
            $canvas.Dispose()
        }
    }
    finally {
        $source.Dispose()
    }
    Move-Item -LiteralPath $tempPath -Destination $path -Force
}

Write-Host "Normalized $($tankFiles.Count) T-72 frames and 5 shield walk frames."
