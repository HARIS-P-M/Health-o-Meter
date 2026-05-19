import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { foodLogAPI } from '@/lib/api';
import { normalizeFoodName } from '@/lib/meal-processing';

export interface FoodItem {
  id?: string;
  name: string;
  meal_type: 'morning' | 'afternoon' | 'evening';
  health_score: number;
  logged_at: string;
}

export function useFoodLogs() {
  const [foodLogs, setFoodLogs] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const calculateHealthScore = (foodName: string): number => {
    // Expanded list of healthy and unhealthy foods for better recognition
    const healthyFoods = [
      'salad', 'fruit', 'vegetable', 'nuts', 'yogurt', 'fish', 'chicken', 'quinoa', 'oats', 'smoothie',
      'apple', 'banana', 'broccoli', 'spinach', 'kale', 'avocado', 'berries', 'salmon', 'tuna',
      'egg', 'tofu', 'lentil', 'bean', 'chickpea', 'hummus', 'greens', 'almond', 'walnut',
      'sweet potato', 'brown rice', 'whole grain', 'whole wheat', 'idli', 'sambar', 'dosa',
      'cucumber', 'carrot', 'tomato', 'olive oil', 'green tea', 'water', 'milk', 'protein'
    ];
    
    const unhealthyFoods = [
      'pizza', 'burger', 'fries', 'candy', 'soda', 'ice cream', 'cake', 'chips', 'donut', 'cookies',
      'fried', 'fast food', 'hot dog', 'white bread', 'sausage', 'bacon', 'sugar', 'sugary',
      'processed', 'cheese', 'mayo', 'mayonnaise', 'chocolate', 'pastry', 'croissant', 
      'soft drink', 'energy drink', 'alcohol', 'beer', 'wine', 'deep fried', 'butter'
    ];

    // Normalize and clean the food name
    const name = normalizeFoodName(foodName).toLowerCase();
    
    // Handle combination foods by checking if there are both healthy and unhealthy components
    const healthyCount = healthyFoods.filter(food => name.includes(food)).length;
    const unhealthyCount = unhealthyFoods.filter(food => name.includes(food)).length;
    
    if (healthyCount > 0 && unhealthyCount === 0) {
      // Purely healthy food
      return Math.floor(Math.random() * 25) + 70; // 70-95%
    } else if (unhealthyCount > 0 && healthyCount === 0) {
      // Purely unhealthy food
      return Math.floor(Math.random() * 35) + 20; // 20-55%
    } else if (healthyCount > 0 && unhealthyCount > 0) {
      // Mixed food - balanced but leaning toward the dominant category
      const healthRatio = healthyCount / (healthyCount + unhealthyCount);
      return Math.floor(Math.random() * 20) + 40 + Math.floor(healthRatio * 20); // 40-80% depending on ratio
    } else {
      // Unknown food
      return Math.floor(Math.random() * 30) + 50; // 50-80%
    }
  };

  const getCurrentMealType = (): 'morning' | 'afternoon' | 'evening' => {
    // Always return evening as the active meal
    return 'evening';
  };

  const logFood = async (foodName: string, mealType?: 'morning' | 'afternoon' | 'evening') => {
    if (!user) return;
    
    // Clean up the food name and normalize it
    const cleanedFoodName = normalizeFoodName(foodName);
    if (!cleanedFoodName) {
      toast.error('⚠️ Please enter a valid food name');
      return { success: false, error: 'Invalid food name' };
    }
    
    const meal = mealType || getCurrentMealType();
    const healthScore = calculateHealthScore(cleanedFoodName);
    
    try {
      await foodLogAPI.create(cleanedFoodName, meal, healthScore);

      const newFood: FoodItem = {
        name: cleanedFoodName,
        meal_type: meal,
        health_score: healthScore,
        logged_at: new Date().toISOString()
      };

      setFoodLogs(prev => [...prev, newFood]);
      
      // Determine emoji and message based on health score
      let emoji = '⚡';
      let message = '';
      
      if (healthScore >= 80) {
        emoji = '🔋⚡';
        message = `Great choice! ${cleanedFoodName} logged`;
      } else if (healthScore >= 60) {
        emoji = '💚';
        message = `${cleanedFoodName} logged`;
      } else if (healthScore >= 40) {
        emoji = '⚠️';
        message = `${cleanedFoodName} logged`;
      } else {
        emoji = '🚨';
        message = `${cleanedFoodName} logged - consider healthier options`;
      }
      
      toast.success(`${emoji} ${message} • ${healthScore}% health score`);

      // Notify other hook instances to refresh
      window.dispatchEvent(new CustomEvent('foodlogs:updated'));
      
      return { success: true, healthScore };
    } catch (error) {
      console.error('Error logging food:', error);
      toast.error('⚠️ Failed to log food, please try again 🔄.');
      return { success: false, error };
    }
  };

  const getTodaysFoodLogs = () => {
    const today = new Date().toDateString();
    return foodLogs.filter(log => new Date(log.logged_at).toDateString() === today);
  };

  const getDailyScore = () => {
    const todayLogs = getTodaysFoodLogs();
    if (todayLogs.length === 0) return 0;
    
    const average = todayLogs.reduce((sum, log) => sum + log.health_score, 0) / todayLogs.length;
    return Math.round(average);
  };

  const getPeriodScore = (period: 'morning' | 'afternoon' | 'evening') => {
    const todayLogs = getTodaysFoodLogs();
    const periodLogs = todayLogs.filter(log => log.meal_type === period);
    
    if (periodLogs.length === 0) return 0;
    const average = periodLogs.reduce((sum, log) => sum + log.health_score, 0) / periodLogs.length;
    return Math.round(average);
  };

  const hasPeriodLogs = (period: 'morning' | 'afternoon' | 'evening') => {
    const todayLogs = getTodaysFoodLogs();
    return todayLogs.some(log => log.meal_type === period);
  };

  const fetchFoodLogs = async () => {
    if (!user) return;
    
    try {
      const response = await foodLogAPI.getAll();
      setFoodLogs(response.data);
    } catch (error) {
      console.error('Error fetching food logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFoodLogs();
  }, [user]);

  // Listen for food logs updates and refresh
  useEffect(() => {
    const handleFoodLogsUpdate = () => {
      fetchFoodLogs();
    };
    
    window.addEventListener('foodlogs:updated', handleFoodLogsUpdate);
    return () => window.removeEventListener('foodlogs:updated', handleFoodLogsUpdate);
  }, [user]);

  return {
    foodLogs,
    loading,
    logFood,
    getTodaysFoodLogs,
    getDailyScore,
    getPeriodScore,
    hasPeriodLogs,
    getCurrentMealType
  };
}