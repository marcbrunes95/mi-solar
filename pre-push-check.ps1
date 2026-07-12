Write-Host "Iniciant comprovacions pre-push de seguretat i IA..." -ForegroundColor Cyan

$errorsDetectats = 0

# 1. Comprovar si .env està al .gitignore
Write-Host "01 | Verificant .env al .gitignore..."
$gitignore = Get-Content ".gitignore" -ErrorAction SilentlyContinue
if ($null -eq $gitignore -or -not ($gitignore -match "^\.env$|^\.env\*(?!\.example)")) {
    Write-Host "  [❌] ERROR: No he trobat una regla estricta per a '.env' al teu .gitignore!" -ForegroundColor Red
    $errorsDetectats++
} else {
    Write-Host "  [✅] .env protegit." -ForegroundColor Green
}

# 2. Comprovar si existeix .env.example
Write-Host "02 | Verificant l'existència de .env.example..."
if (-not (Test-Path ".env.example" -PathType Leaf) -and -not (Test-Path ".env.template" -PathType Leaf)) {
    Write-Host "  [❌] ERROR: Falta el fitxer .env.example per guiar l'equip." -ForegroundColor Red
    $errorsDetectats++
} else {
    Write-Host "  [✅] .env.example trobat." -ForegroundColor Green
}

# 3. Comprovar si settings.local.json està al .gitignore
Write-Host "03 | Verificant settings.local.json al .gitignore..."
if ($null -eq $gitignore -or -not ($gitignore -match "settings\.local\.json")) {
    Write-Host "  [❌] ERROR: Els teus ajustos locals (settings.local.json) no estan ignorats." -ForegroundColor Red
    $errorsDetectats++
} else {
    Write-Host "  [✅] Ajustos locals protegits." -ForegroundColor Green
}

# 4. Comprovar permisos perillosos a settings.json
Write-Host "04 | Verificant permisos a settings.json..."
$settingsPath = ".claude/settings.json"
if (Test-Path $settingsPath) {
    $settingsContent = Get-Content $settingsPath -Raw
    if ($settingsContent -match "bypassPermissions") {
        Write-Host "  [❌] ERROR: S'ha detectat 'bypassPermissions' activat! Mode massa permissiu." -ForegroundColor Red
        $errorsDetectats++
    } else {
        Write-Host "  [✅] Permisos en ordre (sense bypass)." -ForegroundColor Green
    }
} else {
    Write-Host "  [✅] No hi ha settings.json local (s'apliquen regles globals)." -ForegroundColor Green
}

# 5. Comprovar tokens hardcodejats (Anthropic i OpenAI)
Write-Host "05 | Cercant tokens hardcodejats (sk-ant, sk-proj)..."
# Utilitzem 'git grep' perquè només busqui dins l'historial del projecte, ignorant carpetes com node_modules
$tokens = git grep -E -i "(sk-ant-|sk-proj-|sk-[a-zA-Z0-9]{32,})" -- ":(exclude)pre-push-check.ps1"
if ($tokens) {
    Write-Host "  [❌] ERROR CRÍTIC: S'han trobat possibles API Keys al codi!" -ForegroundColor Red
    Write-Host $tokens -ForegroundColor Yellow
    $errorsDetectats++
} else {
    Write-Host "  [✅] Codi net. No s'han detectat claus." -ForegroundColor Green
}

Write-Host "------------------------------------------------"
if ($errorsDetectats -gt 0) {
    Write-Host "🛑 PUSH BLOQUEJAT: S'han trobat $errorsDetectats errors de seguretat. Arregla'ls abans de fer git push." -ForegroundColor Red
    exit 1
} else {
    Write-Host "🚀 TOT CORRECTE! Pots fer 'git push' amb tranquil·litat." -ForegroundColor Green
    exit 0
}