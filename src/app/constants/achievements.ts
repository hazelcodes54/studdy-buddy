import type { UserStats } from '../types/user';

export const achievementDefinitions = [
  // Streak Achievements
  {
    id: 'first_study',
    name: 'First Steps',
    description: 'Complete your first study session',
    icon: '🎯',
    category: 'Getting Started',
    rarity: 'bronze' as const,
    maxProgress: 1,
    condition: (stats: UserStats) => stats.totalStudySessions >= 1
  },
  {
    id: 'streak_3',
    name: 'Building Momentum',
    description: 'Study for 3 days in a row',
    icon: '🔥',
    category: 'Streaks',
    rarity: 'bronze' as const,
    maxProgress: 3,
    condition: (stats: UserStats) => stats.currentStreak >= 3
  },
  {
    id: 'streak_7',
    name: 'Week Warrior',
    description: 'Study for 7 days in a row',
    icon: '⚡',
    category: 'Streaks',
    rarity: 'silver' as const,
    maxProgress: 7,
    condition: (stats: UserStats) => stats.currentStreak >= 7
  },
  {
    id: 'streak_30',
    name: 'Dedication Master',
    description: 'Study for 30 days in a row',
    icon: '👑',
    category: 'Streaks',
    rarity: 'gold' as const,
    maxProgress: 30,
    condition: (stats: UserStats) => stats.currentStreak >= 30
  },
  // Card Completion Achievements
  {
    id: 'cards_10',
    name: 'Quick Learner',
    description: 'Complete 10 flashcards',
    icon: '📚',
    category: 'Progress',
    rarity: 'bronze' as const,
    maxProgress: 10,
    condition: (stats: UserStats) => stats.cardsCompleted >= 10
  },
  {
    id: 'cards_100',
    name: 'Studying Strong',
    description: 'Complete 100 flashcards',
    icon: '💪',
    category: 'Progress',
    rarity: 'silver' as const,
    maxProgress: 100,
    condition: (stats: UserStats) => stats.cardsCompleted >= 100
  },
  {
    id: 'cards_500',
    name: 'Knowledge Seeker',
    description: 'Complete 500 flashcards',
    icon: '🧠',
    category: 'Progress',
    rarity: 'gold' as const,
    maxProgress: 500,
    condition: (stats: UserStats) => stats.cardsCompleted >= 500
  },
  {
    id: 'cards_1000',
    name: 'Master Scholar',
    description: 'Complete 1000 flashcards',
    icon: '🏆',
    category: 'Progress',
    rarity: 'platinum' as const,
    maxProgress: 1000,
    condition: (stats: UserStats) => stats.cardsCompleted >= 1000
  },
  // Language Mastery
  {
    id: 'polyglot_3',
    name: 'Polyglot Apprentice',
    description: 'Study 3 different languages',
    icon: '🌍',
    category: 'Languages',
    rarity: 'silver' as const,
    maxProgress: 3,
    condition: (stats: UserStats) => stats.languagesStudied.size >= 3
  },
  {
    id: 'polyglot_5',
    name: 'Language Explorer',
    description: 'Study 5 different languages',
    icon: '🗺️',
    category: 'Languages',
    rarity: 'gold' as const,
    maxProgress: 5,
    condition: (stats: UserStats) => stats.languagesStudied.size >= 5
  },
  // Perfect Sessions
  {
    id: 'perfect_1',
    name: 'Perfectionist',
    description: 'Complete a study session with 100% accuracy',
    icon: '⭐',
    category: 'Excellence',
    rarity: 'bronze' as const,
    maxProgress: 1,
    condition: (stats: UserStats) => stats.perfectSessions >= 1
  },
  {
    id: 'perfect_10',
    name: 'Consistency Expert',
    description: 'Complete 10 perfect study sessions',
    icon: '💎',
    category: 'Excellence',
    rarity: 'gold' as const,
    maxProgress: 10,
    condition: (stats: UserStats) => stats.perfectSessions >= 10
  },
  // Topic Exploration
  {
    id: 'explorer',
    name: 'Topic Explorer',
    description: 'Study all 5 different topics',
    icon: '🎨',
    category: 'Exploration',
    rarity: 'silver' as const,
    maxProgress: 5,
    condition: (stats: UserStats) => stats.topicsStudied.size >= 5
  },
  // Difficulty Progression
  {
    id: 'challenger',
    name: 'Challenge Accepted',
    description: 'Complete sessions in all difficulty levels',
    icon: '⚔️',
    category: 'Challenge',
    rarity: 'gold' as const,
    maxProgress: 3,
    condition: (stats: UserStats) => stats.difficultiesCompleted.size >= 3
  },
  // Special Achievements
  {
    id: 'early_bird',
    name: 'Early Bird',
    description: 'Study before 8 AM',
    icon: '🌅',
    category: 'Special',
    rarity: 'bronze' as const,
    maxProgress: 1,
    condition: () => {
      const now = new Date();
      return now.getHours() < 8;
    }
  },
  {
    id: 'night_owl',
    name: 'Night Owl',
    description: 'Study after 10 PM',
    icon: '🦉',
    category: 'Special',
    rarity: 'bronze' as const,
    maxProgress: 1,
    condition: () => {
      const now = new Date();
      return now.getHours() >= 22;
    }
  },
  {
    id: 'weekend_warrior',
    name: 'Weekend Warrior',
    description: 'Study on both Saturday and Sunday',
    icon: '🏃‍♂️',
    category: 'Special',
    rarity: 'silver' as const,
    maxProgress: 2,
    condition: () => {
      // This would need more complex tracking
      return false; // Placeholder for now
    }
  },
  {
    id: 'challenge_master',
    name: 'Challenge Master',
    description: 'Score 80% or higher on an advanced challenge',
    icon: '🏆',
    category: 'Challenge',
    rarity: 'gold' as const,
    maxProgress: 1,
    condition: () => false // Manually triggered
  }
];