import os
import json
import google.generativeai as genai
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure API key
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("ERROR: GEMINI_API_KEY not found in .env file")
    exit(1)

# Configure the Gemini model
try:
    genai.configure(api_key=api_key)
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                
    # List available models to help diagnose issues
    print("Listing available models...")
    models = genai.list_models()
    model_names = [model.name for model in models]
    print(f"Available models: {model_names}")
    
    # Use a model from the available list - gemini-1.5-pro is available
    model = genai.GenerativeModel('models/gemini-1.5-pro')
    print("Gemini API configured successfully with models/gemini-1.5-pro")
except Exception as e:
    print(f"ERROR configuring Gemini API: {e}")
    exit(1)

app = Flask(__name__)
CORS(app, supports_credentials=True)

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "message": "Gemini AI Flask Server is running"})

@app.route('/api/ai/health-advice', methods=['POST'])
def health_advice():
    try:
        data = request.json
        if not data or 'query' not in data:
            return jsonify({"error": "Missing query parameter"}), 400

        query = data['query']
        request_type = data.get('type', 'general')
        print(f"Received {request_type} query: {query[:100]}...")
        
        # Handle different types of requests
        if request_type == 'suggestions':
            prompt = f"""As a health AI assistant, analyze the user context and provide personalized suggestions.

{query}

Respond in exactly this format:
NUTRITION: [specific nutrition tip based on the context]
HYDRATION: [hydration reminder appropriate for the time/situation]  
EXERCISE: [exercise suggestion suitable for current conditions]
GENERAL: [general wellness tip relevant to the user]

Keep each suggestion under 50 words and make them actionable."""

        elif request_type == 'health_analysis':
            prompt = f"""As a health AI analyst, carefully analyze the provided health data and identify any concerning patterns or positive behaviors.

{query}

Based on the analysis, provide specific health alerts ONLY if there are actual concerns. Format your response as:

ALERT_TYPE|CATEGORY|SEVERITY|TITLE|MESSAGE|RECOMMENDATIONS

Where:
- ALERT_TYPE: warning, danger, info, or success
- CATEGORY: nutrition, hydration, activity, or general
- SEVERITY: low, medium, high, or critical
- TITLE: Brief alert title (max 30 chars)
- MESSAGE: Clear explanation (max 80 chars)  
- RECOMMENDATIONS: 2-3 specific actions separated by semicolons

If the health patterns look good with no significant concerns, respond with exactly: "NO_ALERTS_NEEDED"

Only create alerts for actual health issues that need attention."""

        else:
            # Regular health question
            if any(keyword in query.lower() for keyword in ["is", "are", "eat", "food", "meal", "breakfast", "lunch", "dinner"]):
                prompt = f"""As a nutrition expert, evaluate this food/meal: "{query}"
                            Provide a brief assessment (1-2 sentences) of its nutritional value.
                            Include an emoji at the beginning of your response to indicate if it's:
                            🟢 (healthy), 🟡 (moderate), or 🔴 (less healthy).
                            Keep your response under 150 characters."""
            else:
                prompt = f"""As a health assistant, answer this health question briefly: "{query}"
                            Provide practical, evidence-based advice in 1-2 sentences.
                            Include an emoji at the beginning that represents your answer.
                            Keep your response under 150 characters."""

        print(f"Sending prompt to Gemini: {prompt[:200]}...")
        
        # Generate response from Gemini
        try:
            response = model.generate_content(prompt)
            ai_response = response.text
            print(f"Gemini response: {ai_response[:200]}...")
            return jsonify({"response": ai_response})
        except Exception as api_error:
            error_str = str(api_error)
            print(f"Gemini API error: {error_str}")
            
            # Check for quota exceeded errors
            if "quota exceeded" in error_str.lower() or "429" in error_str:
                # Try a fallback model
                try:
                    # Use a lighter model that might have less quota restrictions
                    fallback_model = genai.GenerativeModel('models/gemini-1.5-flash-8b')
                    fallback_response = fallback_model.generate_content(prompt)
                    ai_response = fallback_response.text
                    print(f"Fallback model response: {ai_response[:200]}...")
                    return jsonify({"response": ai_response, "fallback": True})
                except Exception as fallback_error:
                    print(f"Fallback model error: {str(fallback_error)}")
                    # Return fallback content that doesn't require API call
                    if request_type == 'suggestions':
                        return jsonify({
                            "response": "NUTRITION: Start your day with protein-rich foods like eggs or Greek yogurt for sustained energy.\nHYDRATION: Drink a glass of water right now and aim for 8 glasses throughout the day.\nEXERCISE: Consider a 15-minute morning walk to boost your metabolism and energy levels.\nGENERAL: Take 5 minutes to practice deep breathing for stress reduction and mental clarity.",
                            "fallback": True
                        })
                    elif request_type == 'health_analysis':
                        return jsonify({"response": "NO_ALERTS_NEEDED", "fallback": True})
                    else:
                        return jsonify({"response": "I'm currently unable to provide detailed health advice due to service limitations. Please try again later.", "fallback": True})
            else:
                return jsonify({"error": error_str}), 500
    
    except Exception as e:
        print(f"ERROR processing request: {str(e)}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = 5050
    print(f"Starting Flask server on port {port}")
    app.run(debug=True, port=port)