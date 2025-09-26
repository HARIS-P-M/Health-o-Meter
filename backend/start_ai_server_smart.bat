@echo off
echo.
echo ===== Health-o-Meter Gemini AI Server =====
echo.

REM Set font color to green
color 0A

REM Check if Python is installed
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH
    echo Please install Python and try again
    pause
    exit /b 1
)

REM Check Python version
python --version
echo.

REM Install required packages
echo Installing required packages...
pip install flask flask-cors python-dotenv google-generativeai

REM Clear screen
cls

echo ===== Starting Gemini AI Server =====
echo.
echo This server automatically finds an available port
echo The frontend will be updated to use this port
echo.
echo Press Ctrl+C to stop the server
echo.

REM Run the server
python auto_port_server.py

pause