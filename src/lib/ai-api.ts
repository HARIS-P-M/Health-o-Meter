// Smart API Configuration for Gemini AI
// This version provides fallbacks when the AI server is not available

import axios from 'axios';

const EXPRESS_API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Fallback responses when AI server is not available
const fallbackResponses = {
  healthAdvice: {
    general: "🍎 This is a fallback response. The AI server is currently not running, but you can still log your meals and track your health.",
    food: "🍽️ Try to eat a balanced diet with plenty of fruits and vegetables. This is a fallback response as the AI server is not running.",
    exercise: "💪 Regular exercise is important for overall health. This is a fallback response as the AI server is not running.",
    sleep: "😴 Good sleep is essential for health. This is a fallback response as the AI server is not running."
  },
  suggestions: {
    motivation: "Keep going with your health journey!",
    action: "Try drinking more water today.",
    gamification: "You're making progress every day!"
  }
};

// Check if both servers are running and accessible
export const checkServerConnectivity = async (): Promise<{
  aiServer: boolean;
  backendServer: boolean;
  message?: string;
}> => {
  try {
    // Skip AI server check, assume it's not available
    
    // Check Node.js backend only
    const backendResponse = await axios.get(`${EXPRESS_API_BASE_URL}/health`, { 
      timeout: 2000,
      headers: { 'Accept': 'application/json' } 
    }).catch(() => null);
    
    return {
      aiServer: false, // Assume AI server is not available
      backendServer: !!backendResponse,
      message: !backendResponse ? "Backend Server not accessible" : "AI Server not running (expected)"
    };
  } catch (error) {
    console.error("Error checking server connectivity:", error);
    return {
      aiServer: false,
      backendServer: false,
      message: "Failed to check server connectivity"
    };
  }
};

// Public API interface - using direct Node.js backend for all requests
export const getAIBaseUrl = async (): Promise<string> => {
  return EXPRESS_API_BASE_URL;
};

export const getHealthAdvice = async (query: string, type: string = 'general'): Promise<any> => {
  try {
    console.log('AI API request:', { query, type });
    
    // Check if we're online at all
    if (!navigator.onLine) {
      console.warn('Device is offline, using fallback content');
      return { 
        text: fallbackResponses.healthAdvice.general,
        fallback: true 
      };
    }

    // Try to use the backend server directly
    try {
      const token = localStorage.getItem('authToken');
      const headers: any = {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await axios.post(
        `${EXPRESS_API_BASE_URL}/ai/health-advice`,
        { query, type },
        { 
          timeout: 30000,
          headers
        }
      );
      
      if (response.data) {
        return response.data;
      }
    } catch (backendError) {
      console.warn('Backend AI API error, using fallback:', backendError);
      // Continue to fallback
    }
    
    // If we get here, provide a fallback response based on query type
    let fallbackText = fallbackResponses.healthAdvice.general;
    
    // Simple content matching for better fallback responses
    if (query.toLowerCase().includes('food') || query.toLowerCase().includes('eat') || 
        query.toLowerCase().includes('meal') || query.toLowerCase().includes('diet')) {
      fallbackText = fallbackResponses.healthAdvice.food;
    } else if (query.toLowerCase().includes('exercise') || query.toLowerCase().includes('workout') || 
               query.toLowerCase().includes('activity')) {
      fallbackText = fallbackResponses.healthAdvice.exercise;
    } else if (query.toLowerCase().includes('sleep') || query.toLowerCase().includes('rest') || 
               query.toLowerCase().includes('bed')) {
      fallbackText = fallbackResponses.healthAdvice.sleep;
    }
    
    return {
      text: fallbackText,
      fallback: true
    };
  } catch (error: any) {
    console.error('AI API error:', error);
    
    // Return a fallback response for any error
    return { 
      text: fallbackResponses.healthAdvice.general,
      fallback: true 
    };
  }
};