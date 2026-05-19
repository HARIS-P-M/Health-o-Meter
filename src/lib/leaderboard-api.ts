// Leaderboard API service
import { API_BASE_URL } from './api';

export interface LeaderboardUser {
  rank: number;
  name: string;
  streak: string;
  points: number;
  badge: string;
  highlight?: 'gold' | 'silver' | 'bronze';
  avatar?: string;
  userId?: string;
  isCurrentUser?: boolean;
  daysLogged?: number;
  avgDailyScore?: number;
}

export interface LeaderboardStats {
  totalUsers: number;
  totalPoints: number;
  longestStreak: number;
  weekStartDate: string;
  weekEndDate: string;
  lastReset?: string;
  nextReset?: string;
}

// Real API functions
export const leaderboardApi = {
  // Get current week's leaderboard from backend
  async getWeeklyLeaderboard(): Promise<LeaderboardUser[]> {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/leaderboard/weekly`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch leaderboard: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Format the response to match LeaderboardUser interface
      return data.map((user: any, index: number) => ({
        rank: user.rank || index + 1,
        name: user.name,
        streak: user.streak,
        points: user.points,
        badge: user.badge,
        userId: user.userId,
        daysLogged: user.daysLogged,
        avgDailyScore: user.avgDailyScore,
        highlight: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : undefined,
        isCurrentUser: false
      }));
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      // Return empty array on error instead of using mock data
      return [];
    }
  },

  // Get leaderboard statistics from backend
  async getLeaderboardStats(): Promise<LeaderboardStats> {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/leaderboard/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch stats: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching leaderboard stats:', error);
      
      // Return default stats on error
      const now = new Date();
      const monday = new Date(now);
      const dayOfWeek = now.getDay();
      const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      monday.setDate(now.getDate() + daysToMonday);
      monday.setHours(0, 0, 0, 0);
      
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);
      
      return {
        totalUsers: 0,
        totalPoints: 0,
        longestStreak: 0,
        weekStartDate: monday.toISOString(),
        weekEndDate: sunday.toISOString()
      };
    }
  },

  // Get user's current rank and position
  async getUserRank(userId: string): Promise<LeaderboardUser | null> {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/leaderboard/user-rank/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch user rank: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        rank: data.rank,
        name: data.name,
        streak: `🔥 ${data.streak} days`,
        points: data.score,
        badge: data.badge,
        userId: userId,
        isCurrentUser: true,
        daysLogged: data.daysLogged
      };
    } catch (error) {
      console.error('Error fetching user rank:', error);
      return null;
    }
  },

  // Trigger weekly reset (admin only)
  async resetWeeklyScores(): Promise<boolean> {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/leaderboard/reset-weekly`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Error resetting weekly scores:', error);
      return false;
    }
  },

  // Generate invite link for sharing
  generateInviteLink(userName: string): string {
    const baseUrl = window.location.origin;
    const inviteCode = btoa(`${userName}_${Date.now()}`).substring(0, 10);
    return `${baseUrl}/join?invite=${inviteCode}&ref=${encodeURIComponent(userName)}`;
  }
};

// Helper functions for leaderboard logic
export const leaderboardUtils = {
  // Calculate points based on daily health scores
  calculateWeeklyPoints(dailyScores: number[]): number {
    const basePoints = dailyScores.reduce((sum, score) => sum + score, 0);
    const consistencyBonus = dailyScores.length >= 7 ? 20 : 0;
    const perfectDaysBonus = dailyScores.filter(score => score >= 90).length * 5;
    
    return Math.round(basePoints + consistencyBonus + perfectDaysBonus);
  },

  // Determine badge based on performance
  getBadgeForPerformance(points: number, streak: number, rank: number): string {
    if (rank === 1) return "Consistency King 👑";
    if (rank === 2) return "Early Bird 🌅";
    if (rank === 3) return "Challenger 💪";
    if (streak >= 7) return "Week Warrior ⚔️";
    if (points >= 120) return "Point Master 💎";
    if (streak >= 5) return "Streak Builder 🔥";
    if (points >= 100) return "Water Hero 💧";
    return "Starter Pack 🚀";
  },

  // Format streak display
  formatStreak(days: number): string {
    if (days === 0) return "Start today! 🌱";
    if (days === 1) return "🔥 1 day";
    return `🔥 ${days} days`;
  },

  // Calculate time until next Monday reset
  getTimeUntilReset(): { days: number; hours: number; minutes: number; totalMinutes: number } {
    const now = new Date();
    const nextMonday = new Date();
    const daysUntilMonday = (1 - now.getDay() + 7) % 7 || 7;
    
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    nextMonday.setHours(0, 0, 0, 0);
    
    const timeDiff = nextMonday.getTime() - now.getTime();
    const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
    const totalMinutes = Math.floor(timeDiff / (1000 * 60));
    
    return { days, hours, minutes, totalMinutes };
  },

  // Check if a reset should occur (current week is different from user's week start date)
  shouldResetWeeklyScores(lastResetDate: Date | string): boolean {
    const lastReset = new Date(lastResetDate);
    const now = new Date();
    
    // Get Monday of current week
    const currentMonday = new Date(now);
    const dayOfWeek = now.getDay();
    const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    currentMonday.setDate(now.getDate() + daysToMonday);
    currentMonday.setHours(0, 0, 0, 0);
    
    return lastReset.getTime() < currentMonday.getTime();
  }
};