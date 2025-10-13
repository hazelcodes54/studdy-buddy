export interface UserStats {
  totalStudySessions: number;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: Date | null;
  cardsCompleted: number;
  perfectSessions: number;
  languagesStudied: Set<string>;
  topicsStudied: Set<string>;
  difficultiesCompleted: Set<string>;
  totalStudyTime: number; // in minutes
  averageAccuracy: number;
  achievementsUnlocked: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  rarity: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  unlocked: boolean;
  unlockedAt?: Date;
  progress: number;
  maxProgress: number;
  condition: (stats: UserStats) => boolean;
}

export interface UserProfile {
  avatar: string;
  displayName: string;
  learningGoal: string;
  preferredLanguages: string[];
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface ShuffledFlashcard extends Flashcard {
  originalIndex: number;
}