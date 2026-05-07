import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Clock, Utensils, Mic } from 'lucide-react';
import { useFoodLogs } from '@/hooks/useFoodLogs';
import { cn } from '@/lib/utils';
import { VoiceRecognition } from '@/components/VoiceRecognition';

export function FoodLogging() {
  const [foodInput, setFoodInput] = useState('');
  const [selectedMeal, setSelectedMeal] = useState<'morning' | 'afternoon' | 'evening' | null>(null);
  const [isListening, setIsListening] = useState(false);
  const { logFood, getCurrentMealType, hasPeriodLogs } = useFoodLogs();

  const getCurrentHour = () => new Date().getHours();
  
  const isMealTimeActive = (meal: 'morning' | 'afternoon' | 'evening') => {
    const hour = getCurrentHour();
    const hasLogged = hasPeriodLogs(meal);
    
    switch (meal) {
      case 'morning':
        return hour >= 6 && hour < 12 && !hasLogged;
      case 'afternoon':
        return hour >= 12 && hour < 17 && !hasLogged;
      case 'evening':
        return (hour >= 17 || hour < 1) && !hasLogged; // From 5 PM to 1 AM
      default:
        return false;
    }
  };

  const getMealEmoji = (meal: 'morning' | 'afternoon' | 'evening') => {
    switch (meal) {
      case 'morning': return '🌅';
      case 'afternoon': return '☀️';
      case 'evening': return '🌙';
    }
  };

  const getMealStatus = (meal: 'morning' | 'afternoon' | 'evening') => {
    const hasLogged = hasPeriodLogs(meal);
    const isActive = isMealTimeActive(meal);
    
    if (hasLogged) return { text: 'Logged ✅', variant: 'default' as const };
    if (isActive) return { text: 'Log Now! ⚡', variant: 'default' as const };
    return { text: 'Not Time Yet ⏰', variant: 'secondary' as const };
  };

  const handleLogFood = async () => {
    if (!foodInput.trim()) {
      return;
    }

    const mealType = selectedMeal || getCurrentMealType();
    const result = await logFood(foodInput.trim(), mealType);
    
    if (result?.success) {
      setFoodInput('');
      setSelectedMeal(null);
    }
  };

  const meals: Array<'morning' | 'afternoon' | 'evening'> = ['morning', 'afternoon', 'evening'];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Utensils className="w-5 h-5" />
          Log Your Food 🍽️
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          ✨ Buttons adapt to time of day! Log food to see your health impact.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Meal Time Buttons */}
        <div className="grid grid-cols-3 gap-2">
          {meals.map((meal) => {
            const isActive = isMealTimeActive(meal);
            const status = getMealStatus(meal);
            
            return (
              <Button
                key={meal}
                variant={selectedMeal === meal ? 'default' : isActive ? 'outline' : 'secondary'}
                size="sm"
                disabled={!isActive && !selectedMeal}
                onClick={() => setSelectedMeal(selectedMeal === meal ? null : meal)}
                className={cn(
                  "flex flex-col h-auto p-3 gap-1",
                  isActive && "ring-2 ring-primary/50 animate-pulse"
                )}
              >
                <div className="flex items-center gap-1">
                  <span className="text-lg">{getMealEmoji(meal)}</span>
                  <span className="text-xs font-medium capitalize">{meal}</span>
                </div>
                <Badge variant={status.variant} className="text-xs px-1 py-0 h-4">
                  {status.text}
                </Badge>
              </Button>
            );
          })}
        </div>

        {/* Food Input with Voice Recognition */}
        <div className="space-y-2">
          <div className="flex gap-2 relative">
            <Input
              placeholder={isListening ? "🎤 Listening..." : "🍎 Enter food name or use voice..."}
              value={foodInput}
              onChange={(e) => setFoodInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleLogFood()}
              className={cn(
                "flex-1",
                isListening && "border-primary animate-pulse bg-primary/5"
              )}
              disabled={isListening}
            />
            <VoiceRecognition 
              onResult={(result) => {
                if (result.transcript) {
                  setFoodInput(result.transcript);
                  if (result.mealType) {
                    setSelectedMeal(result.mealType);
                  }
                }
              }}
              isListening={isListening}
              setIsListening={setIsListening}
              disabled={!!foodInput.trim()}
            />
            <Button 
              onClick={handleLogFood}
              disabled={!foodInput.trim()}
              size="sm"
              className="bg-primary hover:bg-primary/80"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          
          {isListening && (
            <p className="text-xs text-primary animate-pulse flex items-center gap-1">
              <Mic className="w-3 h-3" /> Listening... Say what you ate, like "I had oatmeal for breakfast"
            </p>
          )}
          
          {/* Fallback option if voice recognition fails */}
          <p className="text-xs text-muted-foreground mt-1">
            If voice isn't working, you can type your meal directly in the input field above.
          </p>
        </div>

        {/* Current Time Indicator */}
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span>
            Current time: {new Date().toLocaleTimeString()} • 
            Active meal: {getMealEmoji(getCurrentMealType())} {getCurrentMealType()}
          </span>
        </div>

        {/* Tips */}
        <div className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-lg space-y-2">
          <p>
            💡 <strong>Voice recognition tips:</strong> 
          </p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Click the <Mic className="inline w-3 h-3" /> button and <strong>allow microphone access</strong> when prompted</li>
            <li>Speak clearly and say phrases like "<em>I ate oatmeal for breakfast</em>" or "<em>I had pizza for dinner</em>"</li>
            <li>If it's not working, try using Chrome or Edge browser for better compatibility</li>
            <li>You can always type your meal manually if voice recognition isn't working</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}