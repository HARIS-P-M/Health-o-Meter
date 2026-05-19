import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Clock, Utensils, Mic } from 'lucide-react';
import { useFoodLogs } from '@/hooks/useFoodLogs';
import { cn } from '@/lib/utils';
import { VoiceRecognition } from '@/components/VoiceRecognition';
import { useToast } from '@/hooks/use-toast';

export function FoodLogging() {
  const [foodInput, setFoodInput] = useState('');
  const [selectedMeal, setSelectedMeal] = useState<'morning' | 'afternoon' | 'evening' | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [showImageCapture, setShowImageCapture] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { logFood, getCurrentMealType, hasPeriodLogs } = useFoodLogs();
  const { toast } = useToast();

  // Gemini API key
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || "AIzaSyBTP_Y6J5rqxc18iOcHb7Q8iKUFCGnDG_k";

  // Cleanup camera stream on component unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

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

  const handleVoiceResult = (result: { transcript: string; mealType: 'morning' | 'afternoon' | 'evening' | null }) => {
    setFoodInput(result.transcript);
    if (result.mealType) {
      setSelectedMeal(result.mealType);
    }
    setIsListening(false);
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
      setSelectedImage(null);
    }
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 10MB 📁",
          variant: "destructive",
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
        analyzeFoodImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      toast({
        title: "Invalid image",
        description: "Please select a valid image file (PNG, JPG, GIF)",
        variant: "destructive",
      });
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setStream(mediaStream);
      setShowImageCapture(true);
      toast({
        title: "Camera ready",
        description: "Position your food and capture 📹",
      });
    } catch (error) {
      toast({
        title: "Camera access denied",
        description: "Please use file upload instead. ❌",
        variant: "destructive",
      });
    }
  };

  const captureImage = () => {
    const video = document.getElementById('food-camera-video') as HTMLVideoElement;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (video && context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);
      
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      setSelectedImage(imageData);
      setShowImageCapture(false);
      
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
      
      analyzeFoodImage(imageData);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowImageCapture(false);
  };

  const analyzeFoodImage = async (imageData: string) => {
    setIsAnalyzing(true);
    
    const base64Image = imageData.split(',')[1];
    const mimeType = imageData.split(';')[0].split(':')[1];
    
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;

    const prompt = `Identify the food items in this image and list only the food names separated by commas. 
    Be specific about the food items you can see. For example: "rice, chicken curry, naan bread" or "apple, banana, yogurt".
    Only return the food names, nothing else. If you cannot identify any food, return "unknown food item".`;

    const payload = {
      contents: [{
        parts: [
          { text: prompt },
          { inlineData: { mimeType: mimeType, data: base64Image } }
        ]
      }]
    };

    try {
      toast({
        title: "Identifying food items...",
        description: "🤖 Please wait while the image is analyzed.",
      });
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const responseData = await response.json();
      
      if (!response.ok) {
        throw new Error(responseData?.error?.message || `HTTP error: ${response.status}`);
      }

      const candidate = responseData.candidates?.[0];
      if (candidate?.content?.parts?.[0]?.text) {
        const foodNames = candidate.content.parts[0].text.trim();
        setFoodInput(foodNames);
        toast({
          title: "Food identified",
          description: "You can edit the names before logging 🎉",
        });
      } else {
        throw new Error("Could not identify food items");
      }
    } catch (error: any) {
      console.error("Error analyzing food:", error);
      toast({
        title: "Could not identify food",
        description: "Please type manually. ❌",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetImageCapture = () => {
    setSelectedImage(null);
    setShowImageCapture(false);
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    const fileInput = document.getElementById('food-image-upload') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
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