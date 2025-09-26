import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { authenticateToken } from './auth.js';

const router = express.Router();

// Debug middleware to log requests
router.use((req, res, next) => {
  console.log(`AI Request: ${req.method} ${req.path}`, req.body);
  next();
});

// Health check route - no authentication required
router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI API is operational' });
});

// Authentication middleware for protected routes
router.use(authenticateToken);

// New endpoint for health advice and food suggestions
router.post('/health-advice', async (req, res) => {
  try {
    console.log('Received health advice request:', req.body);
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }
    
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('Missing API key');
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    console.log('Using API key:', apiKey.substring(0, 5) + '...');
    
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      let prompt;
      // Check if query is a question or a food item
      if (query.includes('?') || 
          /^(how|what|when|why|where|can|should|is|are|do|does)/i.test(query)) {
        // It's a health question
        prompt = `You are a friendly health coach who gives helpful, science-based advice. Please answer this health question concisely in 2-3 sentences. Include one emoji in your response. 
        
        Health Question: ${query}`;
      } else {
        // It's likely a food item
        prompt = `You are a nutrition expert who evaluates foods. For this food item, provide:
        1. A brief health rating (healthy, moderate, or less healthy)
        2. 1-2 specific nutrition facts about this food
        3. A quick tip for how to make it healthier or incorporate it into a balanced diet
        
        Keep your response under 3 sentences total and include one relevant emoji.
        
        Food to evaluate: ${query}`;
      }

      console.log('Sending prompt to Gemini:', prompt.substring(0, 50) + '...');
      
      const result = await model.generateContent({ 
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 200,
        }
      });
      
      const text = result?.response?.text?.() || '';
      if (!text) {
        console.error('Empty response from Gemini AI');
        return res.status(502).json({ error: 'Empty response from AI' });
      }
      
      console.log('Gemini response:', text.substring(0, 50) + '...');
      res.json({ text });
    } catch (aiError) {
      console.error('AI generation error:', aiError);
      // Check for common Gemini API errors and provide fallbacks
      if (aiError.toString().includes('quota')) {
        return res.status(429).json({ error: 'AI quota exceeded', fallback: true });
      }
      res.status(500).json({ error: 'AI generation failed', details: String(aiError?.message || aiError) });
    }
  } catch (err) {
    console.error('AI health advice error:', err);
    res.status(500).json({ error: 'AI advice failed', details: String(err?.message || err) });
  }
});

router.post('/suggest', async (req, res) => {
  try {
    const { energy, xp, fatigue, hydrationPercent, recent } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are a friendly dietitian + fitness coach. Given this user state, reply with three short lines exactly matching this format:\n- Motivation: ...\n- Suggested Action: ...\n- Gamification Message: ...\n\nUser State:\nEnergy: ${energy}\nXP: ${xp}\nFatigue: ${fatigue}\nHydration: ${hydrationPercent}%\nRecent: ${JSON.stringify(recent || {})}`;

    const result = await model.generateContent({ contents: [{ role: 'user', parts: [{ text: prompt }] }] });
    const text = result?.response?.text?.() || '';
    if (!text) {
      return res.status(502).json({ error: 'Empty response from AI' });
    }
    res.json({ text });
  } catch (err) {
    console.error('AI suggest error:', err);
    // Check for quota errors
    if (err.toString().includes('quota')) {
      return res.status(429).json({ error: 'AI quota exceeded', fallback: true });
    }
    res.status(500).json({ error: 'AI suggestion failed', details: String(err?.message || err) });
  }
});

export default router;