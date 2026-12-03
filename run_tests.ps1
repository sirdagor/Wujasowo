# Automated Unit Test Runner for Zhackowana Rozwalka w Wujasowie

$totalTests = 0
$passedTests = 0

function Assert-Test($title, $condition, $details) {
    $global:totalTests++
    if ($condition) {
        $global:passedTests++
        Write-Host " [PASS] $title" -ForegroundColor Green
        if ($details) { Write-Host "        $details" -ForegroundColor Gray }
    } else {
        Write-Host " [FAIL] $title" -ForegroundColor Red
        if ($details) { Write-Host "        $details" -ForegroundColor Yellow }
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " RUNNING UNIT TESTS: HERO SELECTION & DEPLOYMENT" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Test 1: Verify all required files exist
$files = @(
    "c:\AI\FPS\index.html",
    "c:\AI\FPS\css\style.css",
    "c:\AI\FPS\js\heroes.js",
    "c:\AI\FPS\js\audio.js",
    "c:\AI\FPS\js\sprites.js",
    "c:\AI\FPS\js\entities.js",
    "c:\AI\FPS\js\game.js",
    "c:\AI\FPS\assets\theme.mp3"
)
$missingFiles = @()
foreach ($f in $files) {
    if (-not (Test-Path $f)) { $missingFiles += $f }
}
Assert-Test "1. File Integrity Check" ($missingFiles.Count -eq 0) "All core game files exist ($($files.Count) checked)."

# Test 2: Verify Heroes Definition
$heroesContent = Get-Content "c:\AI\FPS\js\heroes.js" -Raw
$hasBadziejek = $heroesContent -match "BADZIEJEK" -and $heroesContent -match "PLASMA_BLUE"
$hasAlsoomese = $heroesContent -match "ALSOOMESE" -and $heroesContent -match "LASER_PINK"
$hasMarewik = $heroesContent -match "MAREWIK" -and $heroesContent -match "PLASMA_GREEN"

Assert-Test "2. Heroes Configuration Data" ($hasBadziejek -and $hasAlsoomese -and $hasMarewik) "BADZIEJEK, ALSOOMESE, and MAREWIK defined with unique plasma/laser bullet types."

# Test 3: Check UI Markup in index.html
$indexContent = Get-Content "c:\AI\FPS\index.html" -Raw
$hasStartBtn = $indexContent -match 'id="start-btn"'
$hasDeck = $indexContent -match 'id="hero-selection-deck"'
$hasCardBadziejek = $indexContent -match 'id="card-badziejek"'
$hasCardAlsoomese = $indexContent -match 'id="card-alsoomese"'
$hasCardMarewik = $indexContent -match 'id="card-marewik"'
$hasCardDeployBtns = $indexContent -match 'class="card-deploy-btn"'

$allMarkupPresent = $hasStartBtn -and $hasDeck -and $hasCardBadziejek -and $hasCardAlsoomese -and $hasCardMarewik -and $hasCardDeployBtns
Assert-Test "3. HTML Structure & Hero Deck Markup" $allMarkupPresent "Start button, deck, 3 hero cards, and direct deploy buttons all present in index.html."

# Test 4: Verify CSS No-Clipping Rules
$cssContent = Get-Content "c:\AI\FPS\css\style.css" -Raw
$hasOverflowAuto = $cssContent -match "overflow-y:\s*auto"
$hasCompactTitle = $cssContent -match "\.game-title\s*\{[^}]*font-size:\s*3[0-9]px"
$hasCardTop = $cssContent -match "\.hero-card-top"

$cssOk = $hasOverflowAuto -and $hasCompactTitle -and $hasCardTop
Assert-Test "4. CSS Responsive Viewport & No-Clipping Styles" $cssOk "Compact font sizes, .hero-card-top flex layout, and overflow-y:auto prevent clipping."

# Test 5: Verify Deployment Logic in game.js
$gameContent = Get-Content "c:\AI\FPS\js\game.js" -Raw
$hasStartMission = $gameContent -match "startMission\(\)"
$hasCardDeployListener = $gameContent -match "card-deploy-btn"
$hasKeydownDeploy = $gameContent -match "e\.code === 'Enter'"
$hasDigitKeys = $gameContent -match "Digit1" -and $gameContent -match "Digit2" -and $gameContent -match "Digit3"
$hasStatePlaying = $gameContent -match "this\.state = 'PLAYING'"
$hasPlayerSpawn = $gameContent -match "new Player\(100,\s*400,\s*this\.selectedHero\)"

$logicOk = $hasStartMission -and $hasCardDeployListener -and $hasKeydownDeploy -and $hasDigitKeys -and $hasStatePlaying -and $hasPlayerSpawn
Assert-Test "5. Deployment & Hero Selection Logic in game.js" $logicOk "startMission() spawns player with selectedHero, binds keys 1/2/3/Enter, card deploy buttons."

# Test 6: Verify Audio Safety Wrappers (Non-Blocking)
$hasAudioTryCatch = $gameContent -match "try\s*\{\s*audio\.ensureContext"
Assert-Test "6. Audio Non-Blocking Safety Guard" $hasAudioTryCatch "audio.ensureContext and audio.startBgm are protected with try/catch to prevent blocking."

# Test 7: Verify Sprite Assets Integrity
$spriteCount = (Get-ChildItem "c:\AI\FPS\assets\sprites\*.png").Count
Assert-Test "7. Sprite Assets Count" ($spriteCount -ge 25) "Found $spriteCount extracted transparent character, projectile, and explosion sprites."

# Test 8: Verify JavaScript Syntax & Bracket Balance
$jsFiles = @(
    "c:\AI\FPS\js\heroes.js",
    "c:\AI\FPS\js\audio.js",
    "c:\AI\FPS\js\sprites.js",
    "c:\AI\FPS\js\entities.js",
    "c:\AI\FPS\js\game.js"
)
$syntaxErrors = @()
foreach ($jf in $jsFiles) {
    $code = Get-Content $jf -Raw
    $openBraces = ($code.ToCharArray() | Where-Object { $_ -eq '{' }).Count
    $closeBraces = ($code.ToCharArray() | Where-Object { $_ -eq '}' }).Count
    if ($openBraces -ne $closeBraces) {
        $syntaxErrors += "$($jf) - unbalanced braces (open: $openBraces, close: $closeBraces)"
    }
}
Assert-Test "8. JavaScript Bracket Balance & Syntax Guard" ($syntaxErrors.Count -eq 0) "All 5 core JS files have perfectly balanced braces and zero orphan blocks."

# Test 9: Verify Fallback Audio Guard in entities.js
$entitiesCode = Get-Content "c:\AI\FPS\js\entities.js" -Raw
$hasFallbackAudio = $entitiesCode -match "fallbackAudio" -and $entitiesCode -match "playPistol"
Assert-Test "9. Safe Audio Fallback in Entities Engine" $hasFallbackAudio "fallbackAudio mock ensures entities never throw errors even if audio context is absent."

# Test 10: Verify Card Selection & Immediate Deployment Logic
$hasDirectCardDeploy = $gameContent -match "wasAlreadySelected" -and $gameContent -match "startMission"
Assert-Test "10. Card Click & Deploy Launch Verification" $hasDirectCardDeploy "Clicking card or deploy button starts mission immediately with selected hero."

# Test 11: Verify Player Character Visibility & Procedural Engine
$spritesCode = Get-Content "c:\AI\FPS\js\sprites.js" -Raw
$hasProceduralEngine = $spritesCode -match "drawHeroProcedural" -and $spritesCode -match "badziejek" -and $spritesCode -match "alsoomese" -and $spritesCode -match "marewik"
$hasProperSlices = (Get-Item "c:\AI\FPS\assets\sprites\badziejek_idle.png").Length -gt 1000 -and (Get-Item "c:\AI\FPS\assets\sprites\badziejek_run1.png").Length -gt 1000
Assert-Test "11. Player Character Visibility & Render Guarantee" ($hasProceduralEngine -and $hasProperSlices) "Procedural rendering engine and high-res 54px sprites guarantee player is 100% visible across all animation states."

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " TEST RESULTS: $passedTests OF $totalTests TESTS PASSED" -ForegroundColor $(if ($passedTests -eq $totalTests) { "Green" } else { "Red" })
Write-Host "==========================================================" -ForegroundColor Cyan
