# Health-o-meter Access Guide

Write-Host "`n===== Health-o-meter Buddy - Access Guide =====`n" -ForegroundColor Cyan

# Express backend check
$expressRunning = $false
$expressStatus = netstat -ano | findstr ":5000"
if ($expressStatus) {
    $expressRunning = $true
    Write-Host "✅ Express backend is RUNNING on port 5000" -ForegroundColor Green
} else {
    Write-Host "❌ Express backend is NOT running" -ForegroundColor Red
    Write-Host "   To start: cd backend; node server.js" -ForegroundColor Yellow
}

# Flask AI check
$flaskRunning = $false
$flaskStatus = netstat -ano | findstr ":5050"
if ($flaskStatus) {
    $flaskRunning = $true
    Write-Host "✅ Flask AI server is RUNNING on port 5050" -ForegroundColor Green
} else {
    Write-Host "❌ Flask AI server is NOT running" -ForegroundColor Red
    Write-Host "   To start: cd backend; python flask_ai_server.py" -ForegroundColor Yellow
}

# Vite check
$viteRunning = $false
$vitePort = 0
$vite8080Status = netstat -ano | findstr ":8080"
$vite8081Status = netstat -ano | findstr ":8081"
if ($vite8080Status) {
    $viteRunning = $true
    $vitePort = 8080
    Write-Host "✅ Vite frontend is RUNNING on port 8080" -ForegroundColor Green
} elseif ($vite8081Status) {
    $viteRunning = $true
    $vitePort = 8081
    Write-Host "✅ Vite frontend is RUNNING on port 8081" -ForegroundColor Green
} else {
    Write-Host "❌ Vite frontend is NOT running" -ForegroundColor Red
    Write-Host "   To start: npx vite --host" -ForegroundColor Yellow
}

# Get network IP address
$localIP = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -like "*Wi-Fi*" -or $_.InterfaceAlias -like "*Ethernet*" } | Where-Object { $_.IPAddress -ne "127.0.0.1" } | Select-Object -First 1).IPAddress

# Only provide access instructions if all servers are running
if ($expressRunning -and $flaskRunning -and $viteRunning) {
    Write-Host "`n✨ All services are running! ✨" -ForegroundColor Magenta
    Write-Host "`n=== PC Access ===" -ForegroundColor White
    Write-Host "Open your browser and go to:" -ForegroundColor White
    Write-Host "http://localhost:$vitePort" -ForegroundColor Cyan

    Write-Host "`n=== Mobile Access ===" -ForegroundColor White
    Write-Host "1. Make sure your phone is on the same WiFi network" -ForegroundColor White
    Write-Host "2. Open your phone's browser and go to:" -ForegroundColor White
    Write-Host "http://$localIP`:$vitePort" -ForegroundColor Magenta
} else {
    Write-Host "`n⚠️ Some services are not running. Please start all services." -ForegroundColor Yellow
}

Write-Host "`n=== Start All Services ===" -ForegroundColor White
Write-Host "Run these commands in separate terminals:" -ForegroundColor White
Write-Host "1. cd backend; node server.js" -ForegroundColor Cyan
Write-Host "2. cd backend; python flask_ai_server.py" -ForegroundColor Cyan
Write-Host "3. npx vite --host" -ForegroundColor Cyan

Write-Host "`nPress Enter to close..." -NoNewline -ForegroundColor Yellow
Read-Host