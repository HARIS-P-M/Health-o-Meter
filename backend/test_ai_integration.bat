@echo off
echo.
echo ===== Testing Health-o-Meter AI Integration =====
echo.

echo [1/3] Testing Flask AI Server (Port 5050)...
curl -s http://localhost:5050/health
echo.
echo.

echo [2/3] Testing Node.js Backend (Port 5000)...
curl -s http://localhost:5000/api/health
echo.
echo.

echo [3/3] Testing AI Integration End-to-End...
echo Sending test query to Node.js backend...
curl -s -X POST http://localhost:5000/api/ai/health-advice ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer test" ^
  -d "{\"query\":\"What is a healthy snack?\",\"type\":\"general\"}"
echo.
echo.

echo ===== Test Complete =====
echo.
echo If you see responses above, the AI integration is working!
echo If you see errors about rate limits (429), the OpenRouter API has a quota limit.
echo.
pause
