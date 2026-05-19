import express from 'express';
import User from '../models/User.js';
import FoodLog from '../models/FoodLog.js';
import { authenticateToken } from './auth.js';

const router = express.Router();

// Helper function to get Monday of the current week
function getMonday(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Helper function to get Sunday of the current week
function getSunday(date = new Date()) {
  const monday = getMonday(date);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return sunday;
}

// Calculate user's weekly score from food logs
async function calculateWeeklyScore(userId, startDate = getMonday()) {
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 7);

  // Get all food logs for the week
  const foodLogs = await FoodLog.find({
    userId: userId,
    loggedAt: {
      $gte: startDate,
      $lt: endDate
    }
  });

  if (foodLogs.length === 0) {
    return {
      score: 0,
      streak: 0,
      daysLogged: 0,
      avgDailyScore: 0
    };
  }

  // Calculate base score from food logs
  const totalScore = foodLogs.reduce((sum, log) => sum + (log.health_score || 0), 0);
  const avgScore = Math.round(totalScore / foodLogs.length);

  // Get unique days logged (for streak)
  const daysLogged = new Set();
  foodLogs.forEach(log => {
    const date = new Date(log.loggedAt);
    daysLogged.add(date.toDateString());
  });

  // Calculate streak (consecutive days of logging)
  let streak = 0;
  const sortedDates = Array.from(daysLogged).sort();
  let consecutiveDays = 1;

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i - 1]);
    const currDate = new Date(sortedDates[i]);
    const dayDiff = (currDate - prevDate) / (1000 * 60 * 60 * 24);

    if (dayDiff === 1) {
      consecutiveDays++;
    } else {
      streak = Math.max(streak, consecutiveDays);
      consecutiveDays = 1;
    }
  }
  streak = Math.max(streak, consecutiveDays);

  // Calculate bonus points
  const consistencyBonus = daysLogged.size >= 7 ? 20 : 0;
  const perfectDaysBonus = foodLogs.filter(log => (log.health_score || 0) >= 90).length * 5;
  const streakBonus = streak >= 5 ? 15 : 0;

  const weeklyScore = Math.round(avgScore + consistencyBonus + perfectDaysBonus + streakBonus);

  return {
    score: weeklyScore,
    streak: streak,
    daysLogged: daysLogged.size,
    avgDailyScore: avgScore,
    totalLogs: foodLogs.length
  };
}

// GET /api/leaderboard/weekly - Get weekly leaderboard
router.get('/weekly', async (req, res) => {
  try {
    const weekStartDate = getMonday();
    
    // Get all users with calculated weekly scores
    const users = await User.find(
      { weekStartDate: { $gte: weekStartDate } },
      'firstName lastName weeklyScore weeklyStreak currentStreak totalBadges userId points'
    ).sort({ weeklyScore: -1 });

    // Calculate fresh scores and ranks
    const leaderboardData = await Promise.all(
      users.map(async (user, index) => {
        const scoreData = await calculateWeeklyScore(user._id);
        return {
          rank: index + 1,
          name: `${user.firstName} ${user.lastName || ''}`.trim(),
          streak: `🔥 ${scoreData.streak} days`,
          points: scoreData.score,
          badge: getBadgeForPerformance(scoreData.score, scoreData.streak, index + 1),
          userId: user._id.toString(),
          daysLogged: scoreData.daysLogged,
          avgDailyScore: scoreData.avgDailyScore
        };
      })
    );

    res.json(leaderboardData);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// GET /api/leaderboard/stats - Get leaderboard statistics
router.get('/stats', async (req, res) => {
  try {
    const weekStartDate = getMonday();
    const weekEndDate = getSunday();

    const users = await User.find();
    const totalUsers = users.length;

    // Calculate aggregated stats
    let totalPoints = 0;
    let longestStreak = 0;

    for (const user of users) {
      const scoreData = await calculateWeeklyScore(user._id);
      totalPoints += scoreData.score;
      longestStreak = Math.max(longestStreak, scoreData.streak);
    }

    res.json({
      totalUsers,
      totalPoints,
      longestStreak,
      weekStartDate: weekStartDate.toISOString(),
      weekEndDate: weekEndDate.toISOString(),
      lastReset: weekStartDate.toISOString(),
      nextReset: new Date(weekStartDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
    });
  } catch (error) {
    console.error('Error fetching leaderboard stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/leaderboard/user-rank/:userId - Get specific user's rank
router.get('/user-rank/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const scoreData = await calculateWeeklyScore(user._id);
    
    // Get user's rank
    const usersAbove = await User.countDocuments({
      weeklyScore: { $gt: scoreData.score }
    });
    const rank = usersAbove + 1;

    res.json({
      rank,
      name: `${user.firstName} ${user.lastName || ''}`.trim(),
      score: scoreData.score,
      streak: scoreData.streak,
      daysLogged: scoreData.daysLogged,
      badge: getBadgeForPerformance(scoreData.score, scoreData.streak, rank)
    });
  } catch (error) {
    console.error('Error fetching user rank:', error);
    res.status(500).json({ error: 'Failed to fetch user rank' });
  }
});

// POST /api/leaderboard/reset-weekly - Manual trigger for weekly reset (admin only)
router.post('/reset-weekly', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin (you can add admin role check here)
    const currentWeekStart = getMonday();
    const previousWeekStart = new Date(currentWeekStart);
    previousWeekStart.setDate(previousWeekStart.getDate() - 7);

    // Archive previous week's scores
    const users = await User.find();
    
    for (const user of users) {
      const scoreData = await calculateWeeklyScore(user._id, previousWeekStart);
      const usersAbove = await User.countDocuments({
        weeklyScore: { $gt: scoreData.score }
      });
      const rank = usersAbove + 1;

      // Add to history
      await User.updateOne(
        { _id: user._id },
        {
          $push: {
            weeklyScoreHistory: {
              weekStartDate: previousWeekStart,
              weekEndDate: getSunday(previousWeekStart),
              score: scoreData.score,
              rank: rank,
              streak: scoreData.streak,
              daysLogged: scoreData.daysLogged
            }
          }
        }
      );
    }

    // Reset current week scores
    await User.updateMany(
      {},
      {
        weeklyScore: 0,
        weeklyStreak: 0,
        weekStartDate: currentWeekStart
      }
    );

    res.json({
      success: true,
      message: 'Weekly scores have been reset',
      weekStartDate: currentWeekStart.toISOString()
    });
  } catch (error) {
    console.error('Error resetting weekly scores:', error);
    res.status(500).json({ error: 'Failed to reset weekly scores' });
  }
});

// Helper function to determine badge based on performance
function getBadgeForPerformance(points, streak, rank) {
  if (rank === 1) return "Consistency King 👑";
  if (rank === 2) return "Early Bird 🌅";
  if (rank === 3) return "Challenger 💪";
  if (streak >= 7) return "Week Warrior ⚔️";
  if (points >= 120) return "Point Master 💎";
  if (streak >= 5) return "Streak Builder 🔥";
  if (points >= 100) return "Water Hero 💧";
  return "Starter Pack 🚀";
}

export default router;
