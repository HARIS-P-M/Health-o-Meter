@echo off
echo.
echo ===== Health-o-Meter OpenRouter AI Server =====
echo.
color 0A

echo Starting OpenRouter AI Server on port 5050...
echo This server uses OpenRouter API with free Gemini model
echo.
echo This window must remain open for the AI to work!
echo Press Ctrl+C to stop the server when done.
echo.

cd /d "%~dp0"
"d:\HACKTRONICS - MTS\health-o-meter\health-o-meter-buddy\.venv\Scripts\python.exe" flask_ai_server.py

pause
