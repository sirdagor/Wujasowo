Add-Type -AssemblyName System.Drawing

function Extract-Sprite {
    param(
        [System.Drawing.Bitmap]$srcBmp,
        [int]$x,
        [int]$y,
        [int]$w,
        [int]$h,
        [string]$outFile
    )
    $rect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
    $crop = $srcBmp.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    
    # Transparent border flood fill
    $visited = New-Object 'bool[,]' $w, $h
    $queue = New-Object System.Collections.Generic.Queue[System.Drawing.Point]
    
    for ($i = 0; $i -lt $w; $i++) {
        $queue.Enqueue((New-Object System.Drawing.Point($i, 0)))
        $queue.Enqueue((New-Object System.Drawing.Point($i, ($h - 1))))
    }
    for ($j = 0; $j -lt $h; $j++) {
        $queue.Enqueue((New-Object System.Drawing.Point(0, $j)))
        $queue.Enqueue((New-Object System.Drawing.Point(($w - 1), $j)))
    }
    
    while ($queue.Count -gt 0) {
        $pt = $queue.Dequeue()
        $px = $pt.X
        $py = $pt.Y
        if ($px -lt 0 -or $px -ge $w -or $py -lt 0 -or $py -ge $h) { continue }
        if ($visited[$px, $py]) { continue }
        $visited[$px, $py] = $true
        
        $c = $crop.GetPixel($px, $py)
        $diff = [Math]::Abs([int]$c.R - [int]$c.G) + [Math]::Abs([int]$c.G - [int]$c.B)
        $isBg = ($c.R -gt 210 -and $c.G -gt 210 -and $c.B -gt 210 -and $diff -lt 14)
        
        if ($isBg) {
            $crop.SetPixel($px, $py, [System.Drawing.Color]::Transparent)
            $queue.Enqueue((New-Object System.Drawing.Point(($px + 1), $py)))
            $queue.Enqueue((New-Object System.Drawing.Point(($px - 1), $py)))
            $queue.Enqueue((New-Object System.Drawing.Point($px, ($py + 1))))
            $queue.Enqueue((New-Object System.Drawing.Point($px, ($py - 1))))
        }
    }
    
    $crop.Save($outFile, [System.Drawing.Imaging.ImageFormat]::Png)
    $crop.Dispose()
    Write-Host "Created $outFile"
}

$sheet1Path = 'C:\Users\sirda\.gemini\antigravity\brain\f63bff0a-98c8-415d-bc2d-4beee63dc38f\.user_uploaded\media_1794828119133_b290f3e1.jpg'
$sheet2Path = 'C:\Users\sirda\.gemini\antigravity\brain\f63bff0a-98c8-415d-bc2d-4beee63dc38f\.user_uploaded\media_1794828119158_44d71ce1.jpg'

$sheet1 = New-Object System.Drawing.Bitmap($sheet1Path)
# Badziejek
Extract-Sprite -srcBmp $sheet1 -x 5 -y 175 -w 32 -h 54 -outFile 'c:\AI\FPS\assets\sprites\badziejek_idle.png'
Extract-Sprite -srcBmp $sheet1 -x 236 -y 175 -w 36 -h 54 -outFile 'c:\AI\FPS\assets\sprites\badziejek_run1.png'
Extract-Sprite -srcBmp $sheet1 -x 280 -y 175 -w 36 -h 54 -outFile 'c:\AI\FPS\assets\sprites\badziejek_run2.png'
Extract-Sprite -srcBmp $sheet1 -x 405 -y 175 -w 35 -h 54 -outFile 'c:\AI\FPS\assets\sprites\badziejek_jump.png'
Extract-Sprite -srcBmp $sheet1 -x 5 -y 275 -w 35 -h 52 -outFile 'c:\AI\FPS\assets\sprites\badziejek_crouch.png'
Extract-Sprite -srcBmp $sheet1 -x 220 -y 275 -w 42 -h 52 -outFile 'c:\AI\FPS\assets\sprites\badziejek_shoot.png'

# Alsoomese
Extract-Sprite -srcBmp $sheet1 -x 525 -y 175 -w 32 -h 54 -outFile 'c:\AI\FPS\assets\sprites\alsoomese_idle.png'
Extract-Sprite -srcBmp $sheet1 -x 745 -y 175 -w 35 -h 54 -outFile 'c:\AI\FPS\assets\sprites\alsoomese_run1.png'
Extract-Sprite -srcBmp $sheet1 -x 785 -y 175 -w 35 -h 54 -outFile 'c:\AI\FPS\assets\sprites\alsoomese_run2.png'
Extract-Sprite -srcBmp $sheet1 -x 905 -y 175 -w 35 -h 54 -outFile 'c:\AI\FPS\assets\sprites\alsoomese_jump.png'
Extract-Sprite -srcBmp $sheet1 -x 515 -y 275 -w 35 -h 52 -outFile 'c:\AI\FPS\assets\sprites\alsoomese_crouch.png'
Extract-Sprite -srcBmp $sheet1 -x 730 -y 275 -w 42 -h 52 -outFile 'c:\AI\FPS\assets\sprites\alsoomese_shoot.png'

$sheet1.Dispose()

$sheet2 = New-Object System.Drawing.Bitmap($sheet2Path)
# Marewik
Extract-Sprite -srcBmp $sheet2 -x 8 -y 185 -w 32 -h 54 -outFile 'c:\AI\FPS\assets\sprites\marewik_idle.png'
Extract-Sprite -srcBmp $sheet2 -x 305 -y 185 -w 36 -h 54 -outFile 'c:\AI\FPS\assets\sprites\marewik_run1.png'
Extract-Sprite -srcBmp $sheet2 -x 360 -y 185 -w 36 -h 54 -outFile 'c:\AI\FPS\assets\sprites\marewik_run2.png'
Extract-Sprite -srcBmp $sheet2 -x 680 -y 185 -w 36 -h 54 -outFile 'c:\AI\FPS\assets\sprites\marewik_jump.png'
Extract-Sprite -srcBmp $sheet2 -x 8 -y 295 -w 35 -h 52 -outFile 'c:\AI\FPS\assets\sprites\marewik_crouch.png'
Extract-Sprite -srcBmp $sheet2 -x 290 -y 295 -w 44 -h 52 -outFile 'c:\AI\FPS\assets\sprites\marewik_shoot.png'
Extract-Sprite -srcBmp $sheet2 -x 85 -y 495 -w 46 -h 42 -outFile 'c:\AI\FPS\assets\sprites\marewik_ghillie.png'

$sheet2.Dispose()

Write-Host "All character sprites extracted and processed successfully!"
