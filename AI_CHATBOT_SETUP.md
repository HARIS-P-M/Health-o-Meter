# Getting the AI Chatbot Working with Gemini

## Solution: Use Python Flask Server

Since the Node.js server on port 5000 is having issues, we've created a Python Flask server that directly connects to the Gemini API. This runs on port 5050 (avoiding the port conflict) and provides reliable access to the AI features.

### Setup the Flask Server:

1. Open a terminal in the backend folder:
   ```
   cd C:\Users\kalanithi\OneDrive\Documents\New folder\health-o-meter-buddy\backend
   ```

2. Run the start script to install dependencies and launch the server:
   ```
   start_ai_server.bat
   ```
   
   If you prefer to run commands manually:
   ```
   pip install -r requirements.txt
   python flask_ai_server.py
   ```

3. Verify the server is running by opening:
   ```
   http://localhost:5050/health
   ```
   You should see: `{"message":"Gemini AI Flask Server is running","status":"ok"}`

The Help.tsx file has been updated to connect to this Flask server automatically. You do not need to make any additional changes to the frontend code.

## How the Flask Server Works

The Flask server:
1. Runs on port 5050 (avoiding conflict with port 5000)
2. Uses the same Gemini API key from your .env file
3. Provides a dedicated endpoint for health advice
4. Handles both question answering and food evaluation
5. Has enhanced error handling and logging

## Using the AI Chatbot

The Help.tsx file has been updated to:
1. Connect directly to the Flask server on port 5050
2. Use real Gemini AI responses (no more offline mode)
3. Maintain offline fallback capability if the API fails
4. Provide proper error handling and loading states

To use the chatbot with Gemini AI:
1. Make sure the Flask server is running
2. Run your frontend application
3. Navigate to the Help page
4. Enter questions or food items in the AI assistant

## Testing with Real AI

With the Flask server running, the AI chatbot will:
1. Send your query to the Gemini AI through the Flask server
2. Get real AI-powered responses for all your queries
3. Format responses appropriately for questions vs. food items
4. Include helpful emoji in responses
5. Fallback to offline mode only if the server is unavailable

## Troubleshooting

If you encounter issues:
1. Ensure the Flask server is running (check http://localhost:5050/health)
2. Check the Flask server console for error messages
3. Verify your Gemini API key is valid
4. If needed, restart both the Flask server and frontend
5. Check browser console for any connection errors

## The Gemini API Key

The Flask server uses the same GEMINI_API_KEY from your .env file. This powers the AI responses using Google's Gemini 1.5 Flash model.