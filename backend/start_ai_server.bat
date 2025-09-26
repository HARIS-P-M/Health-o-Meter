@echo off
echo Installing Python requirements...
pip install -r requirements.txt
echo.
echo Starting Gemini AI Flask server on port 5050...
echo.
python flask_ai_server.py