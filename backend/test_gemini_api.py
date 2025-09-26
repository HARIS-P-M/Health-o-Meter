import os
import sys
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Check if Gemini API key is available
api_key = os.environ.get('GEMINI_API_KEY')
if not api_key:
    print("ERROR: GEMINI_API_KEY not found in environment variables")
    print("Using default key from your backend/.env file")
    api_key = "AIzaSyB5TWQJB4zTSv4vIFY6Tlvz3I3lY3Kcs2c"

# Try to import google.generativeai
try:
    import google.generativeai as genai
    print("✅ google.generativeai module imported successfully")
except ImportError:
    print("❌ Failed to import google.generativeai")
    print("Installing required packages...")
    
    # Try to install the package
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "google-generativeai"])
    
    try:
        import google.generativeai as genai
        print("✅ google.generativeai installed and imported successfully")
    except ImportError:
        print("❌ Failed to install google.generativeai")
        sys.exit(1)

# Configure the Gemini API
try:
    genai.configure(api_key=api_key)
    print(f"✅ Configured Gemini API with key {api_key[:5]}...{api_key[-4:]}")
except Exception as e:
    print(f"❌ Failed to configure Gemini API: {str(e)}")
    sys.exit(1)

# Try to generate content
try:
    print("\nTesting Gemini API with a simple query...")
    model = genai.GenerativeModel('gemini-1.5-flash')
    response = model.generate_content("What are 3 healthy breakfast options?")
    print("\n✅ Successfully received response from Gemini API:")
    print(f"\n{response.text}\n")
    print("Your Gemini API key is working correctly!")
except Exception as e:
    print(f"\n❌ Failed to generate content: {str(e)}")
    print("Please check your Gemini API key.")
    sys.exit(1)