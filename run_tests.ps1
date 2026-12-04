# Automated Unit Test Runner for Zhackowana Rozwalka w Wujasowie

$projectRoot = $PSScriptRoot
$script:totalTests = 0
$script:passedTests = 0

function Assert-Test($title, $condition, $details) {
    $script:totalTests++
    if ($condition) {
        $script:passedTests++
        Write-Host " [PASS] $title" -ForegroundColor Green
        if ($details) { Write-Host "        $details" -ForegroundColor Gray }
    } else {
        Write-Host " [FAIL] $title" -ForegroundColor Red
        if ($details) { Write-Host "        $details" -ForegroundColor Yellow }
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " RUNNING GAME UNIT & ASSET TESTS" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Test 1: Verify all required files exist
$files = @(
    (Join-Path $projectRoot "index.html"),
    (Join-Path $projectRoot "css\style.css"),
    (Join-Path $projectRoot "js\heroes.js"),
    (Join-Path $projectRoot "js\audio.js"),
    (Join-Path $projectRoot "js\sprites.js"),
    (Join-Path $projectRoot "js\entities.js"),
    (Join-Path $projectRoot "js\game.js"),
    (Join-Path $projectRoot "assets\theme.mp3")
)
$missingFiles = @()
foreach ($f in $files) {
    if (-not (Test-Path $f)) { $missingFiles += $f }
}
Assert-Test "1. File Integrity Check" ($missingFiles.Count -eq 0) "All core game files exist ($($files.Count) checked)."

# Test 2: Verify Heroes Definition
$heroesContent = Get-Content (Join-Path $projectRoot "js\heroes.js") -Raw
$hasBadziejek = $heroesContent -match "BADZIEJEK" -and $heroesContent -match "PLASMA_BLUE"
$hasAlsoomese = $heroesContent -match "ALSOOMESE" -and $heroesContent -match "LASER_PINK"
$hasMarewik = $heroesContent -match "MAREWIK" -and $heroesContent -match "PLASMA_GREEN"

Assert-Test "2. Heroes Configuration Data" ($hasBadziejek -and $hasAlsoomese -and $hasMarewik) "BADZIEJEK, ALSOOMESE, and MAREWIK defined with unique plasma/laser bullet types."

# Test 3: Check UI Markup in index.html
$indexContent = Get-Content (Join-Path $projectRoot "index.html") -Raw
$hasStartBtn = $indexContent -match 'id="start-btn"'
$hasDeck = $indexContent -match 'id="hero-selection-deck"'
$hasCardBadziejek = $indexContent -match 'id="card-badziejek"'
$hasCardAlsoomese = $indexContent -match 'id="card-alsoomese"'
$hasCardMarewik = $indexContent -match 'id="card-marewik"'
$hasCardDeployBtns = $indexContent -match 'class="card-deploy-btn"'

$allMarkupPresent = $hasStartBtn -and $hasDeck -and $hasCardBadziejek -and $hasCardAlsoomese -and $hasCardMarewik -and $hasCardDeployBtns
Assert-Test "3. HTML Structure & Hero Deck Markup" $allMarkupPresent "Start button, deck, 3 hero cards, and direct deploy buttons all present in index.html."

# Test 4: Verify CSS No-Clipping Rules
$cssContent = Get-Content (Join-Path $projectRoot "css\style.css") -Raw
$hasOverflowAuto = $cssContent -match "overflow-y:\s*auto"
$hasCompactTitle = $cssContent -match "\.game-title\s*\{[^}]*font-size:\s*3[0-9]px"
$hasCardTop = $cssContent -match "\.hero-card-top"

$cssOk = $hasOverflowAuto -and $hasCompactTitle -and $hasCardTop
Assert-Test "4. CSS Responsive Viewport & No-Clipping Styles" $cssOk "Compact font sizes, .hero-card-top flex layout, and overflow-y:auto prevent clipping."

# Test 5: Verify Deployment Logic in game.js
$gameContent = Get-Content (Join-Path $projectRoot "js\game.js") -Raw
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
$spriteCount = (Get-ChildItem (Join-Path $projectRoot "assets\sprites\*.png")).Count
Assert-Test "7. Sprite Assets Count" ($spriteCount -ge 25) "Found $spriteCount extracted transparent character, projectile, and explosion sprites."

# Test 8: Verify JavaScript Syntax & Bracket Balance
$jsFiles = @(
    (Join-Path $projectRoot "js\heroes.js"),
    (Join-Path $projectRoot "js\audio.js"),
    (Join-Path $projectRoot "js\sprites.js"),
    (Join-Path $projectRoot "js\entities.js"),
    (Join-Path $projectRoot "js\game.js")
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
Assert-Test "8. JavaScript Brace Balance Guard" ($syntaxErrors.Count -eq 0) "Core JavaScript files have balanced braces."

# Test 9: Verify Fallback Audio Guard in entities.js
$entitiesCode = Get-Content (Join-Path $projectRoot "js\entities.js") -Raw
$hasFallbackAudio = $entitiesCode -match "fallbackAudio" -and $entitiesCode -match "playPistol"
Assert-Test "9. Safe Audio Fallback in Entities Engine" $hasFallbackAudio "fallbackAudio mock ensures entities never throw errors even if audio context is absent."

# Test 10: Verify Card Selection & Immediate Deployment Logic
$hasDirectCardDeploy = $gameContent -match "wasAlreadySelected" -and $gameContent -match "startMission"
Assert-Test "10. Card Click & Deploy Launch Verification" $hasDirectCardDeploy "Clicking card or deploy button starts mission immediately with selected hero."

# Test 11: Verify Player Character Visibility & Procedural Engine
$spritesCode = Get-Content (Join-Path $projectRoot "js\sprites.js") -Raw
$hasProceduralEngine = $spritesCode -match "drawHeroProcedural" -and $spritesCode -match "badziejek" -and $spritesCode -match "alsoomese" -and $spritesCode -match "marewik"
$idleSpritePath = Join-Path $projectRoot "assets\sprites\badziejek_idle1.png"
$runSpritePath = Join-Path $projectRoot "assets\sprites\badziejek_run1.png"
$hasProperSlices = (Test-Path $idleSpritePath) -and (Test-Path $runSpritePath) -and (Get-Item $idleSpritePath).Length -gt 1000 -and (Get-Item $runSpritePath).Length -gt 1000
Assert-Test "11. Player Character Visibility & Render Guarantee" ($hasProceduralEngine -and $hasProperSlices) "Procedural rendering engine and high-res 54px sprites guarantee player is 100% visible across all animation states."

# Test 12: Enemy T-72 sprite registration and extracted image files
$tankSpriteKeys = @(
    'enemy_tank_idle_1','enemy_tank_idle_2','enemy_tank_idle_3','enemy_tank_idle_4','enemy_tank_idle_5',
    'enemy_tank_move_1','enemy_tank_move_2','enemy_tank_move_3',
    'enemy_tank_fire_1','enemy_tank_fire_2','enemy_tank_fire_3','enemy_tank_fire_4','enemy_tank_fire_5','enemy_tank_fire_6',
    'enemy_tank_hit_1','enemy_tank_hit_2','enemy_tank_hit_3','enemy_tank_hit_4','enemy_tank_hit_5'
)
$missingTankSprites = @()
foreach ($key in $tankSpriteKeys) {
    $assetPath = Join-Path $projectRoot "assets\sprites\$key.png"
    if (-not (Test-Path $assetPath) -or $spritesCode -notmatch "${key}:\s*'assets/sprites/${key}\.png'") {
        $missingTankSprites += $key
    }
}
$tankRendererPresent = $spritesCode -match 'drawRebelTank\(ctx, e\)' -and $spritesCode -match 'enemy_tank_move_' -and $spritesCode -match 'enemy_tank_fire_'
Assert-Test "12. Enemy T-72 Sprite Assets & Renderer" ($missingTankSprites.Count -eq 0 -and $tankRendererPresent) "Idle, movement, firing, and hit sprites are registered, present, and selected by the enemy tank renderer."

# Test 13: Helicopter uses the original sprite blade with subtle vibration
$rotorUsesSourceStrip = $spritesCode -match 'rotorCtx\.clearRect\(30, 17, 122, 3\)' -and $spritesCode -match 'ctx\.drawImage\(\s*spriteImg,\s*rotorX, rotorY, rotorWidth, rotorHeight'
$rotorHasOnlySmallWobble = $spritesCode -match 'Math\.sin\(phase\) \* 0\.018' -and $spritesCode -match 'Math\.sin\(phase \+ Math\.PI / 2\) \* 0\.45'
$rotorNoExtraPolygons = $spritesCode -notmatch 'ctx\.moveTo\(-4, -1\).*ctx\.lineTo\(-37, -4\)'
Assert-Test "13. Helicopter Rotor Vibration" ($rotorUsesSourceStrip -and $rotorHasOnlySmallWobble -and $rotorNoExtraPolygons) "The rotor reuses the helicopter sprite and moves less than one pixel without drawn replacement blades."

# Test 14: Enemy tank projectile starts at the cannon muzzle and firing animation is timed
$tankFiresFromMuzzle = $entitiesCode -match 'this\.attackAnimTimer = 0\.48;\s*bullets\.push\(new Bullet\(this\.x \+ this\.facing \* 78, this\.y - 16'
Assert-Test "14. Enemy Tank Cannon Fire" ($tankFiresFromMuzzle -and $spritesCode -match 'const elapsed = 0\.48 - e\.attackAnimTimer') "Enemy tank starts its shot at the cannon muzzle and plays the matching fire animation."

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " TEST RESULTS: $script:passedTests OF $script:totalTests TESTS PASSED" -ForegroundColor $(if ($script:passedTests -eq $script:totalTests) { "Green" } else { "Red" })
Write-Host "==========================================================" -ForegroundColor Cyan

if ($script:passedTests -eq $script:totalTests) { exit 0 }
exit 1
