import os
import sys
from flask import Flask
from flask_cors import CORS

print("=" * 80)
print("DEBUG: Starting minimal Flask server test")
print("=" * 80)

app = Flask(__name__)
CORS(app)

@app.route('/health', methods=['GET'])
def health_check():
    return {"status": "ok", "message": "Test server running"}

if __name__ == '__main__':
    port = 5050
    print(f"DEBUG: About to start Flask on port {port}")
    print(f"DEBUG: Python version: {sys.version}")
    print(f"DEBUG: Flask app: {app}")
    try:
        app.run(debug=False, port=port, host='0.0.0.0', use_reloader=False)
    except Exception as e:
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()
    print("DEBUG: Flask server stopped")
