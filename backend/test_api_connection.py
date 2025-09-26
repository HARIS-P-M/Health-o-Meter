import requests
import json
import sys

# Test the API endpoint
def test_gemini_api():
    url = "http://localhost:5050/api/ai/health-advice"
    headers = {"Content-Type": "application/json"}
    data = {"query": "Is pizza healthy?"}
    
    print(f"\nTesting Gemini AI at: {url}")
    print(f"Sending query: {data['query']}")
    
    try:
        response = requests.post(url, headers=headers, json=data, timeout=15)
        
        print(f"\nStatus Code: {response.status_code}")
        print(f"Headers: {response.headers}")
        
        if response.ok:
            try:
                result = response.json()
                print("\nResponse:")
                print(json.dumps(result, indent=2))
                if "text" in result:
                    print("\nAI response text:")
                    print("-" * 80)
                    print(result["text"])
                    print("-" * 80)
                    print("\nSuccess! The Gemini AI is working correctly.")
                else:
                    print("\nWarning: Response doesn't contain 'text' field")
            except json.JSONDecodeError:
                print("\nError: Response is not valid JSON")
                print(response.text[:500])
        else:
            print("\nError response:")
            print(response.text[:500])
            
    except requests.exceptions.ConnectionError:
        print(f"\nConnection Error: Could not connect to {url}")
        print("Make sure the Flask server is running on port 5050")
    except requests.exceptions.Timeout:
        print(f"\nTimeout Error: The request to {url} timed out")
    except Exception as e:
        print(f"\nUnexpected error: {str(e)}")

if __name__ == "__main__":
    test_gemini_api()