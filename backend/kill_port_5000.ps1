# Find and kill the process using port 5000 on Windows
# Save this as kill_port_5000.ps1

$port = 5000
$processInfo = netstat -ano | findstr ":$port"
$processIdString = $processInfo | Select-String -Pattern "\s+(\d+)$" | ForEach-Object { $_.Matches.Groups[1].Value }

if ($processIdString) {
    $processId = $processIdString.Trim()
    Write-Host "Found process ID $processId using port $port"
    
    $processName = (Get-Process -Id $processId).ProcessName
    Write-Host "Process name: $processName"
    
    $confirmation = Read-Host "Do you want to kill this process? (y/n)"
    if ($confirmation -eq 'y') {
        Write-Host "Killing process ID $processId..."
        taskkill /PID $processId /F
        Write-Host "Process killed"
    } else {
        Write-Host "Process not killed"
    }
} else {
    Write-Host "No process found using port $port"
}