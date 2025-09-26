# Simple script to check services and show access URLs

Write-Host "`n===== Health-o-meter Buddy Mobile Access Guide =====`n" -ForegroundColor Cyan

# Get IP Address
$networkInfo = Get-NetIPAddress -AddressFamily IPv4 | 
    Where-Object { $_.InterfaceAlias -like "*Wi-Fi*" -or $_.InterfaceAlias -like "*Ethernet*" } |
    Where-Object { $_.IPAddress -ne "127.0.0.1" }

$ipAddress = $networkInfo[0].IPAddress

# Check services
Write-Host "Checking services..." -ForegroundColor Yellow

# Express Backend (port 5000)
$expressRunning = Test-NetConnection -ComputerName localhost -Port 5000 -InformationLevel Quiet -WarningAction SilentlyContinue
if ($expressRunning) {
    Write-Host "✅ Express Backend: RUNNING (port 5000)" -ForegroundColor Green
} else {
    Write-Host "❌ Express Backend: NOT RUNNING (port 5000)" -ForegroundColor Red
}

# Flask AI Server (port 5050)
$flaskRunning = Test-NetConnection -ComputerName localhost -Port 5050 -InformationLevel Quiet -WarningAction SilentlyContinue
if ($flaskRunning) {
    Write-Host "✅ Flask AI Server: RUNNING (port 5050)" -ForegroundColor Green
} else {
    Write-Host "❌ Flask AI Server: NOT RUNNING (port 5050)" -ForegroundColor Red
}

# Vite Frontend (port 8080 or 8081)
$port8080Running = Test-NetConnection -ComputerName localhost -Port 8080 -InformationLevel Quiet -WarningAction SilentlyContinue
$port8081Running = Test-NetConnection -ComputerName localhost -Port 8081 -InformationLevel Quiet -WarningAction SilentlyContinue

$vitePort = 0
if ($port8080Running) {
    $vitePort = 8080
    Write-Host "✅ Vite Frontend: RUNNING (port 8080)" -ForegroundColor Green
} elseif ($port8081Running) {
    $vitePort = 8081
    Write-Host "✅ Vite Frontend: RUNNING (port 8081)" -ForegroundColor Green
} else {
    Write-Host "❌ Vite Frontend: NOT RUNNING" -ForegroundColor Red
}

# Show access URL
Write-Host "`nMobile Access Instructions:" -ForegroundColor Magenta
Write-Host "------------------------" -ForegroundColor Magenta

if ($vitePort -gt 0) {
    Write-Host "1. Connect your mobile phone to the same WiFi network as this computer" -ForegroundColor White
    Write-Host "2. Open your mobile browser" -ForegroundColor White
    Write-Host "3. Enter this URL:" -ForegroundColor White
    Write-Host "   http://$($ipAddress):$($vitePort)" -ForegroundColor Green
    Write-Host "`nOnce the app loads, log in with your Health-o-meter credentials." -ForegroundColor White
} else {
    Write-Host "Cannot access app on mobile - Vite server is not running" -ForegroundColor Red
    Write-Host "Please start the Vite server with: npm run dev -- --host" -ForegroundColor Yellow
}

Write-Host "`nPress Enter to close..." -NoNewline -ForegroundColor Yellow
Read-Host