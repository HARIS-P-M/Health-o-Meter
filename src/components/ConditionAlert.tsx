import React, { useState, useEffect } from 'react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { AlertTriangle, CheckCircle, Info, XCircle, RefreshCw, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../lib/api';

interface HealthAlert {
  id: string;
  type: 'warning' | 'danger' | 'info' | 'success';
  category: 'nutrition' | 'hydration' | 'activity' | 'general';
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  actionable: boolean;
  recommendations?: string[];
}

const ConditionAlert: React.FC = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<HealthAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  // Generate AI-powered health alerts
  const generateHealthAlerts = async () => {
    if (!user) return;
    
    setLoading(true);
    setError(null);
    
    try {
      console.log('Generating AI health alerts...');
      
      // Get user's current health data
      const healthData = await getCurrentHealthData();
      
      // Analyze health patterns using Gemini AI
      const aiAlerts = await analyzeHealthWithAI(healthData);
      
      setAlerts(aiAlerts);
      setLastChecked(new Date());
    } catch (err) {
      console.error('Error generating health alerts:', err);
      setError('Unable to generate AI alerts. Using pattern-based analysis.');
      
      // Fallback to rule-based alerts
      const fallbackAlerts = await generateFallbackAlerts();
      setAlerts(fallbackAlerts);
      setLastChecked(new Date());
    } finally {
      setLoading(false);
    }
  };

  const getCurrentHealthData = async () => {
    try {
      const token = localStorage.getItem('authToken');
      
      // Get recent food logs (last 3 days)
      const foodLogsResponse = await fetch(`${API_BASE_URL}/foodlogs/recent?days=3`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const foodLogs = foodLogsResponse.ok ? await foodLogsResponse.json() : [];

      // Get user profile and health goals
      const profileResponse = await fetch(`${API_BASE_URL}/profiles`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const profile = profileResponse.ok ? await profileResponse.json() : {};

      // Analyze patterns
      const patterns = analyzeHealthPatterns(foodLogs);
      
      return {
        foodLogs,
        profile,
        patterns,
        currentTime: new Date(),
        timeAnalysis: getTimeBasedAnalysis()
      };
    } catch (error) {
      console.error('Error getting health data:', error);
      return {
        foodLogs: [],
        profile: {},
        patterns: {},
        currentTime: new Date(),
        timeAnalysis: getTimeBasedAnalysis()
      };
    }
  };

  // Analyze health patterns from user data
  const analyzeHealthPatterns = (foodLogs: any[]) => {
    const today = new Date();
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    
    const todayLogs = foodLogs.filter(log => 
      new Date(log.createdAt).toDateString() === today.toDateString()
    );
    const yesterdayLogs = foodLogs.filter(log => 
      new Date(log.createdAt).toDateString() === yesterday.toDateString()
    );

    return {
      todayMealCount: todayLogs.length,
      yesterdayMealCount: yesterdayLogs.length,
      lastMealTime: todayLogs.length > 0 ? new Date(todayLogs[todayLogs.length - 1].createdAt) : null,
      waterIntakeToday: todayLogs.filter(log => 
        log.foodName?.toLowerCase().includes('water') || 
        log.category?.toLowerCase().includes('drink')
      ).length,
      averageMealsPerDay: Math.round(foodLogs.length / 3), // Over 3 days
      missedMealsPattern: detectMissedMeals(foodLogs),
      nutritionBalance: assessNutritionBalance(todayLogs)
    };
  };

  // Detect missed meals pattern
  const detectMissedMeals = (foodLogs: any[]) => {
    const today = new Date();
    const currentHour = today.getHours();
    
    const todayLogs = foodLogs.filter(log => 
      new Date(log.createdAt).toDateString() === today.toDateString()
    );

    const morningMeals = todayLogs.filter(log => {
      const hour = new Date(log.createdAt).getHours();
      return hour >= 6 && hour <= 10;
    });

    const lunchMeals = todayLogs.filter(log => {
      const hour = new Date(log.createdAt).getHours();
      return hour >= 11 && hour <= 14;
    });

    const dinnerMeals = todayLogs.filter(log => {
      const hour = new Date(log.createdAt).getHours();
      return hour >= 17 && hour <= 21;
    });

    return {
      missedBreakfast: currentHour > 10 && morningMeals.length === 0,
      missedLunch: currentHour > 14 && lunchMeals.length === 0,
      missedDinner: currentHour > 21 && dinnerMeals.length === 0,
      longGapSinceLastMeal: todayLogs.length > 0 ? 
        (Date.now() - new Date(todayLogs[todayLogs.length - 1].createdAt).getTime()) > 6 * 60 * 60 * 1000 : false
    };
  };

  // Assess nutrition balance
  const assessNutritionBalance = (todayLogs: any[]) => {
    const categories = todayLogs.reduce((acc, log) => {
      const category = log.category?.toLowerCase() || 'unknown';
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});

    return {
      hasVegetables: Object.keys(categories).some(cat => 
        cat.includes('vegetable') || cat.includes('salad')
      ),
      hasFruits: Object.keys(categories).some(cat => 
        cat.includes('fruit')
      ),
      hasProteins: Object.keys(categories).some(cat => 
        cat.includes('protein') || cat.includes('meat') || cat.includes('fish')
      ),
      categories
    };
  };

  // Get time-based analysis
  const getTimeBasedAnalysis = () => {
    const now = new Date();
    const hour = now.getHours();
    
    return {
      timeOfDay: hour < 6 ? 'night' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night',
      dayOfWeek: now.getDay(),
      isWeekend: now.getDay() === 0 || now.getDay() === 6,
      currentHour: hour
    };
  };

  // Analyze health with Gemini AI
  const analyzeHealthWithAI = async (healthData: any): Promise<HealthAlert[]> => {
    try {
      const prompt = createHealthAnalysisPrompt(healthData);
      const token = localStorage.getItem('authToken');
      
      const response = await fetch(`${API_BASE_URL}/ai/health-advice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          query: prompt,
          type: 'health_analysis'
        })
      });

      if (!response.ok) {
        throw new Error(`AI API responded with status: ${response.status}`);
      }

      const data = await response.json();
      return parseHealthAlerts(data.response);
    } catch (error) {
      console.error('Error analyzing health with AI:', error);
      throw error;
    }
  };

  // Create comprehensive health analysis prompt
  const createHealthAnalysisPrompt = (healthData: any) => {
    const { patterns, timeAnalysis, profile } = healthData;
    
    return `As a health AI analyst, analyze this user's health patterns and provide specific alerts if needed.

User Health Data:
- Today's meals logged: ${patterns.todayMealCount}
- Water intake entries today: ${patterns.waterIntakeToday}
- Last meal: ${patterns.lastMealTime ? patterns.lastMealTime.toLocaleTimeString() : 'None today'}
- Current time: ${timeAnalysis.timeOfDay} (${timeAnalysis.currentHour}:00)
- Missed meals: Breakfast: ${patterns.missedMealsPattern?.missedBreakfast}, Lunch: ${patterns.missedMealsPattern?.missedLunch}
- Long gap since last meal: ${patterns.missedMealsPattern?.longGapSinceLastMeal}
- Nutrition balance: Vegetables: ${patterns.nutritionBalance?.hasVegetables}, Fruits: ${patterns.nutritionBalance?.hasFruits}, Proteins: ${patterns.nutritionBalance?.hasProteins}

Provide health alerts in this exact format (only include alerts that are actually concerning):
ALERT_TYPE|CATEGORY|SEVERITY|TITLE|MESSAGE|RECOMMENDATIONS

Where:
- ALERT_TYPE: warning, danger, info, or success
- CATEGORY: nutrition, hydration, activity, or general  
- SEVERITY: low, medium, high, or critical
- TITLE: Brief alert title
- MESSAGE: Detailed explanation (max 100 chars)
- RECOMMENDATIONS: 2-3 specific actions (separated by semicolons)

Only provide alerts for actual health concerns. If everything looks good, respond with "NO_ALERTS_NEEDED".`;
  };

  // Parse AI response into health alerts
  const parseHealthAlerts = (aiResponse: string): HealthAlert[] => {
    if (aiResponse.includes('NO_ALERTS_NEEDED')) {
      return [{
        id: `success-${Date.now()}`,
        type: 'success',
        category: 'general',
        title: 'Health Status Good',
        message: 'Your health patterns look great today! Keep up the good work.',
        severity: 'low',
        timestamp: new Date(),
        actionable: false
      }];
    }

    const alerts: HealthAlert[] = [];
    const lines = aiResponse.split('\n').filter(line => line.includes('|'));
    
    lines.forEach(line => {
      const parts = line.split('|');
      if (parts.length >= 6) {
        const [alertType, category, severity, title, message, recommendations] = parts;
        
        alerts.push({
          id: `${category}-${Date.now()}-${Math.random()}`,
          type: alertType.trim() as 'warning' | 'danger' | 'info' | 'success',
          category: category.trim() as 'nutrition' | 'hydration' | 'activity' | 'general',
          title: title.trim(),
          message: message.trim(),
          severity: severity.trim() as 'low' | 'medium' | 'high' | 'critical',
          timestamp: new Date(),
          actionable: true,
          recommendations: recommendations.split(';').map(r => r.trim()).filter(r => r)
        });
      }
    });

    return alerts.length > 0 ? alerts : generateBasicAlert(aiResponse);
  };

  // Generate basic alert if parsing fails
  const generateBasicAlert = (aiResponse: string): HealthAlert[] => {
    return [{
      id: `general-${Date.now()}`,
      type: 'info',
      category: 'general',
      title: 'Health Insight',
      message: aiResponse.slice(0, 100) + (aiResponse.length > 100 ? '...' : ''),
      severity: 'medium',
      timestamp: new Date(),
      actionable: false
    }];
  };

  // Generate fallback alerts using rule-based logic
  const generateFallbackAlerts = async (): Promise<HealthAlert[]> => {
    const healthData = await getCurrentHealthData();
    const { patterns, timeAnalysis } = healthData;
    const alerts: HealthAlert[] = [];

    // Check for missed meals
    if (patterns && 'missedMealsPattern' in patterns && patterns.missedMealsPattern?.missedBreakfast && timeAnalysis.currentHour < 11) {
      alerts.push({
        id: 'missed-breakfast',
        type: 'warning',
        category: 'nutrition',
        title: 'Missed Breakfast',
        message: 'You haven\'t logged breakfast yet. Starting your day with nutrition is important.',
        severity: 'medium',
        timestamp: new Date(),
        actionable: true,
        recommendations: ['Have a balanced breakfast with protein and fiber', 'Try oatmeal with fruits and nuts', 'Don\'t skip meals to maintain energy levels']
      });
    }

    // Check for long gaps between meals
    if (patterns && 'missedMealsPattern' in patterns && patterns.missedMealsPattern?.longGapSinceLastMeal) {
      alerts.push({
        id: 'long-meal-gap',
        type: 'warning',
        category: 'nutrition',
        title: 'Long Time Since Last Meal',
        message: 'It\'s been over 6 hours since your last logged meal.',
        severity: 'high',
        timestamp: new Date(),
        actionable: true,
        recommendations: ['Have a healthy snack or meal soon', 'Regular eating helps maintain blood sugar', 'Consider setting meal reminders']
      });
    }

    // Check hydration
    if (patterns && 'waterIntakeToday' in patterns && patterns.waterIntakeToday < 2 && timeAnalysis.currentHour > 12) {
      alerts.push({
        id: 'low-hydration',
        type: 'info',
        category: 'hydration',
        title: 'Hydration Reminder',
        message: 'Consider increasing your water intake today.',
        severity: 'medium',
        timestamp: new Date(),
        actionable: true,
        recommendations: ['Aim for 8 glasses of water daily', 'Keep a water bottle nearby', 'Add lemon or cucumber for flavor']
      });
    }

    // Check nutrition balance
    if (patterns && 'todayMealCount' in patterns && 'nutritionBalance' in patterns && patterns.todayMealCount > 0 && !patterns.nutritionBalance?.hasVegetables) {
      alerts.push({
        id: 'no-vegetables',
        type: 'info',
        category: 'nutrition',
        title: 'Add More Vegetables',
        message: 'No vegetables logged today. They provide essential nutrients.',
        severity: 'low',
        timestamp: new Date(),
        actionable: true,
        recommendations: ['Add a side salad to your next meal', 'Try steamed or roasted vegetables', 'Smoothies are a great way to add greens']
      });
    }

    // If no issues, provide positive feedback
    if (alerts.length === 0) {
      alerts.push({
        id: 'all-good',
        type: 'success',
        category: 'general',
        title: 'Great Health Habits!',
        message: 'Your health patterns look good today. Keep it up!',
        severity: 'low',
        timestamp: new Date(),
        actionable: false
      });
    }

    return alerts.slice(0, 3); // Max 3 alerts
  };

  // Get alert icon based on type
  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'warning': return AlertTriangle;
      case 'danger': return XCircle;
      case 'success': return CheckCircle;
      case 'info': return Info;
      default: return Info;
    }
  };

  // Get alert variant for styling
  const getAlertVariant = (type: string) => {
    switch (type) {
      case 'danger': return 'destructive';
      case 'warning': return 'default';
      case 'success': return 'default';
      case 'info': return 'default';
      default: return 'default';
    }
  };

  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'secondary';
    }
  };

  // Load alerts on component mount
  useEffect(() => {
    if (user) {
      generateHealthAlerts();
      
      // Set up periodic checking (every 30 minutes)
      const interval = setInterval(generateHealthAlerts, 30 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [user]);

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-500" />
          Health Alerts & Recommendations
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={generateHealthAlerts}
          disabled={loading}
          className="flex items-center gap-1"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Check Health
        </Button>
      </div>

      {error && (
        <Alert variant="default" className="border-orange-200 bg-orange-50">
          <Info className="h-4 w-4" />
          <AlertTitle>Notice</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse border rounded-lg p-4">
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => {
            const AlertIcon = getAlertIcon(alert.type);
            return (
              <Alert key={alert.id} variant={getAlertVariant(alert.type)}>
                <AlertIcon className="h-4 w-4" />
                <div className="flex items-start justify-between w-full">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTitle className="text-sm">{alert.title}</AlertTitle>
                      <Badge variant={getSeverityColor(alert.severity)} className="text-xs">
                        {alert.severity}
                      </Badge>
                    </div>
                    <AlertDescription className="text-sm mb-2">
                      {alert.message}
                    </AlertDescription>
                    
                    {alert.recommendations && alert.recommendations.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs font-medium mb-1">Recommendations:</p>
                        <ul className="text-xs text-gray-600 list-disc list-inside space-y-1">
                          {alert.recommendations.map((rec, index) => (
                            <li key={index}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </Alert>
            );
          })}
          
          {lastChecked && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Clock className="h-3 w-3" />
              Last checked: {lastChecked.toLocaleTimeString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

<<<<<<< HEAD
export default ConditionAlert;
=======
export default ConditionAlert;
>>>>>>> 0dddcf90ae89b1be2397953766d674f09d94dd40
