# Show network information for accessing the Health-o-meter Buddy app

$computerName = $env:COMPUTERNAME
$networkInfo = Get-NetIPAddress -AddressFamily IPv4 | 
    Where-Object { $_.InterfaceAlias -like "*Wi-Fi*" -or $_.InterfaceAlias -like "*Ethernet*" } | 
    Select-Object InterfaceAlias, IPAddress

Write-Host "`n==== Health-o-meter Mobile Access Guide ====`n" -ForegroundColor Green

Write-Host "Computer Name: $computerName`n" -ForegroundColor Yellow

Write-Host "Available network interfaces:" -ForegroundColor Yellow
foreach ($interface in $networkInfo) {
    Write-Host "  Interface: $($interface.InterfaceAlias)" -ForegroundColor Cyan
    Write-Host "  IP Address: $($interface.IPAddress)" -ForegroundColor Cyan
    Write-Host ""
}

Write-Host "To access Health-o-meter Buddy on your mobile phone:" -ForegroundColor Yellow
Write-Host "  1. Make sure your phone is connected to the same WiFi network as this computer" -ForegroundColor White
Write-Host "  2. Open your phone's web browser" -ForegroundColor White
Write-Host "  3. Enter one of these URLs in your browser:" -ForegroundColor White

# Check for Vite ports
$vitePorts = @(8080, 8081)
$activeVitePort = 0

foreach ($port in $vitePorts) {
    $viteStatus = Test-NetConnection -ComputerName localhost -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue
    if ($viteStatus) {
        $activeVitePort = $port
        break
    }
}

# If found active port
if ($activeVitePort -gt 0) {
    foreach ($interface in $networkInfo) {
        if ($interface.IPAddress -ne "127.0.0.1") {
            Write-Host "     http://$($interface.IPAddress):$activeVitePort" -ForegroundColor Magenta
        }
    }
} else {
    # Default to 8080 if no active port found
    foreach ($interface in $networkInfo) {
        if ($interface.IPAddress -ne "127.0.0.1") {
            Write-Host "     http://$($interface.IPAddress):8080" -ForegroundColor Magenta
        }
    }
}
Write-Host ""

Write-Host "Backend services status:" -ForegroundColor Yellow

# Check if port 5000 is open (Express backend)
$expressPort = 5000
$expressStatus = Test-NetConnection -ComputerName localhost -Port $expressPort -InformationLevel Quiet -WarningAction SilentlyContinue
if ($expressStatus) {
    Write-Host "  Express Backend: RUNNING on port $expressPort" -ForegroundColor Green
} else {
    Write-Host "  Express Backend: NOT RUNNING on port $expressPort" -ForegroundColor Red
}

# Check if port 5050 is open (Flask AI server)
$flaskPort = 5050
$flaskStatus = Test-NetConnection -ComputerName localhost -Port $flaskPort -InformationLevel Quiet -WarningAction SilentlyContinue
if ($flaskStatus) {
    Write-Host "  Flask AI Server: RUNNING on port $flaskPort" -ForegroundColor Green
} else {
    Write-Host "  Flask AI Server: NOT RUNNING on port $flaskPort" -ForegroundColor Red
}

# Check if port 8080 or 8081 is open (Vite frontend)
$vitePorts = @(8080, 8081)
$viteRunning = $false
$activeVitePort = 0

foreach ($port in $vitePorts) {
    $viteStatus = Test-NetConnection -ComputerName localhost -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue
    if ($viteStatus) {
        $viteRunning = $true
        $activeVitePort = $port
        break
    }
}

if ($viteRunning) {
    Write-Host "  Vite Frontend: RUNNING on port $activeVitePort" -ForegroundColor Green
} else {
    Write-Host "  Vite Frontend: NOT RUNNING" -ForegroundColor Red
}

Write-Host "`nPress Enter to close..." -ForegroundColor Yellow
Read-Host