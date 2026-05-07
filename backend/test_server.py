import requests
import time

# Wait a moment for server to be ready
time.sleep(2)

# Test health endpoint
try:
    print("Testing http://127.0.0.1:5050/health...")
    response = requests.get("http://127.0.0.1:5050/health", timeout=5)
    print(f"✅ Status Code: {response.status_code}")
    print(f"✅ Response: {response.json()}")
except requests.exceptions.ConnectionError as e:
    print(f"❌ Connection Error: Cannot connect to server")
    print(f"   Details: {e}")
except Exception as e:
    print(f"❌ Error: {e}")

# Test AI endpoint
try:
    print("\nTesting AI health-advice endpoint...")
    response = requests.post(
        "http://127.0.0.1:5050/api/ai/health-advice",
        json={"query": "What is a healthy breakfast?", "type": "general"},
        timeout=30
    )
    print(f"✅ Status Code: {response.status_code}")
    print(f"✅ Response: {response.json()}")
except requests.exceptions.ConnectionError as e:
    print(f"❌ Connection Error: Cannot connect to server")
except Exception as e:
    print(f"❌ Error: {e}")
