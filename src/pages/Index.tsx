import { SideNavigation } from "@/components/SideNavigation";
import { HealthDashboard } from "@/components/HealthDashboard";
import { MealAnalyzer } from "@/components/MealAnalyzer";
import { WeeklyView } from "./WeeklyView";
import { Profile } from "./Profile";
import { Help } from "./Help";
import { AchievementsBadges } from "./AchievementsBadges";
import Leaderboard from "@/components/Leaderboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Battery } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import { useFoodLogs } from "@/hooks/useFoodLogs";
import { useIsMobile } from "@/hooks/use-mobile";

const Index = () => {
  const { user } = useAuth();
  const { getTodaysFoodLogs, getDailyScore } = useFoodLogs();
  const [activeTab, setActiveTab] = useState('daily');
  const isMobile = useIsMobile();
  
  const firstName = user?.firstName || 'Health Hero';
  const todayLogs = getTodaysFoodLogs();
  const dailyScore = getDailyScore();

  const renderTabContent = () => {
    switch (activeTab) {
      case 'daily':
        return (
          <div className="space-y-6">
            {/* Welcome Message - Show only on first visit or when no meals logged */}
            {todayLogs.length === 0 && (
              <Card className="bg-gradient-health text-white border-0">
                <CardContent className="p-8 text-center">
                  <div className="text-6xl mb-4 animate-float">🎯</div>
                  <h2 className="text-3xl md:text-4xl font-bold mb-3">
                    Welcome back, {firstName}! 🥗
                  </h2>
                  <p className="text-xl text-white/90 mb-6 max-w-2xl mx-auto">
                    Your health dashboard is ready! Check your battery levels, log today's meals, 
                    and keep building those healthy streaks! 💪✨
                  </p>
                  <div className="flex flex-wrap justify-center gap-4">
                    <Button size="lg" variant="secondary" className="bg-white text-primary hover:bg-white/90" onClick={() => setActiveTab('meal-analyzer')}>
                      📱 Log Your First Meal
                    </Button>
                    <Button 
                      size="lg" 
                      variant="outline" 
                      className="border-white/30 text-white hover:bg-white/10"
                      onClick={() => setActiveTab('help')}
                    >
                      🔍 How It Works
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* First meal celebration */}
            {todayLogs.length === 1 && (
              <Card className="bg-gradient-battery border-0 text-white">
                <CardContent className="p-6 text-center">
                  <div className="text-4xl mb-3 animate-float">🎉</div>
                  <h3 className="text-xl font-bold mb-2">
                    Woohoo! You logged your first meal today 🍽️
                  </h3>
                  <p className="text-white/90 mb-4">
                    Your health battery is charging! Keep it up! ⚡
                  </p>
                </CardContent>
              </Card>
            )}

            <HealthDashboard />

            {/* Motivational Footer - Show when user has logged meals */}
            {todayLogs.length > 0 && (
              <Card className="bg-gradient-battery border-0">
                <CardContent className="p-6 text-center text-white">
                  <div className="text-3xl mb-3">⚡</div>
                  <h3 className="text-xl font-bold mb-2">
                    Your Health Journey is Powered Up! 
                  </h3>
                  <p className="text-white/90 mb-4">
                    Today's Score: {dailyScore}% • Every healthy choice charges your batteries. 
                    Every streak unlocks new achievements! 🚀
                  </p>
                  <div className="flex items-center justify-center gap-6 text-sm text-white/80">
                    <span>💪 Build Streaks</span>
                    <span>🏆 Earn Badges</span>
                    <span>📈 Track Progress</span>
                    <span>🤖 AI Coaching</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 'meal-analyzer':
        return <MealAnalyzer />;
      case 'weekly':
        return <WeeklyView />;
      case 'achievements':
        return <AchievementsBadges />;
      case 'leaderboard':
        return <Leaderboard />;
      case 'profile':
        return <Profile />;
      case 'help':
        return <Help />;
      default:
        return <HealthDashboard />;
    }
  };

  
  return (
    <div className="min-h-screen bg-gradient-hero">
      <SideNavigation activeTab={activeTab} onTabChange={setActiveTab} />
      
      <main className={`transition-all duration-300 ${isMobile ? 'pt-20' : 'ml-64'} px-4 py-6`}>
        <div className="max-w-7xl mx-auto">
          {/* Welcome Banner */}
          <div className="mb-6 p-4 bg-background/80 backdrop-blur-sm rounded-lg border border-primary/30 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-xl font-medium">
                  Welcome back, <span className="font-bold bg-gradient-health bg-clip-text text-transparent">{firstName}</span>!
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} • {todayLogs.length} meal{todayLogs.length !== 1 ? 's' : ''} logged today
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Battery className="h-4 w-4 text-primary" />
                    Health Battery
                  </span>
                </div>
                <Badge variant={dailyScore > 70 ? "default" : dailyScore > 40 ? "secondary" : "outline"} 
                  className={`text-xs px-3 py-1 ${dailyScore > 70 ? 'bg-primary' : ''}`}>
                  {dailyScore}%
                </Badge>
              </div>
            </div>
          </div>
          
          {renderTabContent()}
        </div>
      </main>
    </div>
  );
};

export default Index;