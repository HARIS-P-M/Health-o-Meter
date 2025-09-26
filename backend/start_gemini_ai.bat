@echo off
color 0A
echo ======================================
echo     HEALTH-O-METER GEMINI AI SERVER
echo ======================================
echo.
echo Starting Gemini AI server on port 5050...
echo.
echo This window must remain open for the AI to work!
echo.
echo Press Ctrl+C to stop the server when done.
echo.
python flask_ai_server.py
pause