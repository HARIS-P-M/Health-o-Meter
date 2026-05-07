import express from 'express';
import axios from 'axios';
import { authenticateToken } from './auth.js';

const router = express.Router();

// Flask AI server URL
const FLASK_AI_SERVER = 'http://localhost:5050';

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
    const { query, type = 'general' } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query parameter is required' });
    }

    console.log('Forwarding request to Flask AI server...');
    
    try {
      // Forward the request to Flask AI server
      const response = await axios.post(`${FLASK_AI_SERVER}/api/ai/health-advice`, {
        query,
        type
      }, {
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const aiResponse = response.data.response;
      if (!aiResponse) {
        console.error('Empty response from Flask AI server');
        return res.status(502).json({ error: 'Empty response from AI' });
      }
      
      console.log('AI response:', aiResponse.substring(0, 50) + '...');
      res.json({ text: aiResponse });
    } catch (aiError) {
      console.error('Flask AI server error:', aiError);
      // Check for common errors
      if (aiError.code === 'ECONNREFUSED') {
        return res.status(503).json({ 
          error: 'AI server not available', 
          fallback: true,
          message: 'Please ensure Flask AI server is running on port 5050'
        });
      }
      if (aiError.response?.status === 429) {
        return res.status(429).json({ error: 'AI quota exceeded', fallback: true });
      }
      res.status(500).json({ 
        error: 'AI generation failed', 
        details: String(aiError?.message || aiError) 
      });
    }
  } catch (err) {
    console.error('AI health advice error:', err);
    res.status(500).json({ error: 'AI advice failed', details: String(err?.message || err) });
  }
});

router.post('/suggest', async (req, res) => {
  try {
    const { energy, xp, fatigue, hydrationPercent, recent } = req.body || {};

    // Build context for Flask AI server
    const query = `User State:\nEnergy: ${energy}\nXP: ${xp}\nFatigue: ${fatigue}\nHydration: ${hydrationPercent}%\nRecent: ${JSON.stringify(recent || {})}`;

    // Forward the request to Flask AI server
    const response = await axios.post(`${FLASK_AI_SERVER}/api/ai/health-advice`, {
      query,
      type: 'suggestions'
    }, {
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    const text = response.data.response;
    if (!text) {
      return res.status(502).json({ error: 'Empty response from AI' });
    }
    res.json({ text });
  } catch (err) {
    console.error('AI suggest error:', err);
    // Check for connection errors
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ 
        error: 'AI server not available', 
        fallback: true,
        message: 'Please ensure Flask AI server is running on port 5050'
      });
    }
    if (err.response?.status === 429) {
      return res.status(429).json({ error: 'AI quota exceeded', fallback: true });
    }
    res.status(500).json({ error: 'AI suggestion failed', details: String(err?.message || err) });
  }
});

export default router;