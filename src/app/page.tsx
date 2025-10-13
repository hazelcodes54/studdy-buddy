'use client';
import { useState, useEffect, useCallback } from 'react';
import './animations.css';

const motivationalQuotes = [
  {
    quote: "The limits of my language mean the limits of my world.",
    author: "Ludwig Wittgenstein"
  },
  {
    quote: "One language sets you in a corridor for life. Two languages open every door along the way.",
    author: "Frank Smith"
  },
  {
    quote: "Learning another language is like becoming another person.",
    author: "Haruki Murakami"
  },
  {
    quote: "To learn a language is to have one more window from which to look at the world.",
    author: "Chinese Proverb"
  },
  {
    quote: "Language is the road map of a culture. It tells you where its people come from and where they are going.",
    author: "Rita Mae Brown"
  }
];

export default function Home() {
  const [showLoginPage, setShowLoginPage] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [step, setStep] = useState(1);
  const [language, setLanguage] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState(motivationalQuotes[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [flashcards, setFlashcards] = useState<Array<{ front: string; back: string }>>([]);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
  const [shuffledCards, setShuffledCards] = useState<Array<{ front: string; back: string; originalIndex: number }>>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [studyMode, setStudyMode] = useState<'grid' | 'single'>('grid');
  const [masteredCards, setMasteredCards] = useState<Set<number>>(new Set());
  const [studyProgress, setStudyProgress] = useState({ correct: 0, total: 0 });
  const [isFlipping, setIsFlipping] = useState(false);
  const [flippingGridCard, setFlippingGridCard] = useState<number | null>(null);
  const [lastRequestTime, setLastRequestTime] = useState(0);
  
  // Challenge system for advanced users
  const [showChallengeModal, setShowChallengeModal] = useState(false);
  // const [challengeEligible, setChallengeEligible] = useState(false); // Currently unused
  const [challengeCards, setChallengeCards] = useState<Array<{ front: string; back: string; challenge_type: string }>>([]);
  const [challengeScore, setChallengeScore] = useState({ correct: 0, total: 0 });
  const [challengeAnswers, setChallengeAnswers] = useState<string[]>([]);
  
  // Profile state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeProfileTab, setActiveProfileTab] = useState<'profile' | 'achievements'>('profile');
  const [userProfile, setUserProfile] = useState({
    avatar: '👤',
    displayName: '',
    learningGoal: '',
    preferredLanguages: [] as string[]
  });

  // Achievement System
  const [achievements, setAchievements] = useState<Array<{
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
    condition: (stats: typeof userStats) => boolean;
  }>>([]);
  
  const [userStats, setUserStats] = useState({
    totalStudySessions: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastStudyDate: null as Date | null,
    cardsCompleted: 0,
    perfectSessions: 0,
    languagesStudied: new Set<string>(),
    topicsStudied: new Set<string>(),
    difficultiesCompleted: new Set<string>(),
    totalStudyTime: 0, // in minutes
    averageAccuracy: 0,
    achievementsUnlocked: 0
  });
  
  const [newlyUnlockedAchievements, setNewlyUnlockedAchievements] = useState<string[]>([]);

  // Text-to-speech functionality
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null);

  // Text-to-speech function
  const speakText = (text: string, language: string, cardId: string): void => {
    // Stop any currently playing speech
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }

    setIsSpeaking(cardId);

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Set language based on the selected language
    const languageCodes: { [key: string]: string } = {
      'French': 'fr-FR',
      'Spanish': 'es-ES',
      'German': 'de-DE',
      'Italian': 'it-IT',
      'Japanese': 'ja-JP',
      'Chinese': 'zh-CN',
      'Korean': 'ko-KR',
      'Portuguese': 'pt-PT',
      'Russian': 'ru-RU',
      'Arabic': 'ar-SA',
      'Dutch': 'nl-NL',
      'Polish': 'pl-PL',
      'Turkish': 'tr-TR',
      'Hindi': 'hi-IN',
      'Swedish': 'sv-SE',
      'Norwegian': 'no-NO',
      'Danish': 'da-DK',
      'Finnish': 'fi-FI',
      'Czech': 'cs-CZ',
      'Hungarian': 'hu-HU'
    };

    utterance.lang = languageCodes[language] || 'en-US';
    utterance.rate = 0.8; // Slightly slower for learning
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onend = () => {
      setIsSpeaking(null);
    };

    utterance.onerror = () => {
      setIsSpeaking(null);
      console.error('Speech synthesis error');
    };

    window.speechSynthesis.speak(utterance);
  };

  // Stop speech function (currently unused)
  // const stopSpeech = (): void => {
  //   if (window.speechSynthesis.speaking) {
  //     window.speechSynthesis.cancel();
  //     setIsSpeaking(null);
  //   }
  // };

  // Generate challenge cards for advanced users
  const generateChallengeCards = async (): Promise<void> => {
    // Generate topic-specific challenges based on user's selection
    const challenges = getTopicSpecificChallenges(language, topic, difficulty);
    
    // Select 5 random challenges from the topic-specific pool
    const selectedChallenges = challenges.sort(() => Math.random() - 0.5).slice(0, 5);
    setChallengeCards(selectedChallenges);
    setChallengeScore({ correct: 0, total: 0 });
  };

  // Get topic-specific challenges
  const getTopicSpecificChallenges = (lang: string, selectedTopic: string, difficultyLevel: string): Array<{ front: string; back: string; challenge_type: string }> => {
    const topicLower = selectedTopic.toLowerCase();
    const langLower = lang.toLowerCase();
    
    // French-specific challenges based on topic and difficulty
    if (langLower === 'french') {
      if (topicLower.includes('greet') || topicLower.includes('basic')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "How do you do?", back: "Comment allez-vous ?", challenge_type: "formal_greeting" },
            { front: "Pleased to meet you", back: "Enchanté(e) de vous rencontrer", challenge_type: "formal_greeting" },
            { front: "It's been a pleasure", back: "Ça a été un plaisir", challenge_type: "formal_greeting" },
            { front: "Allow me to introduce myself", back: "Permettez-moi de me présenter", challenge_type: "formal_greeting" },
            { front: "I hope we meet again soon", back: "J\\'espère qu\\'on se reverra bientôt", challenge_type: "formal_greeting" },
            { front: "Give my regards to...", back: "Transmettez mes salutations à...", challenge_type: "formal_greeting" },
            { front: "Until we meet again", back: "À bientôt", challenge_type: "formal_greeting" },
            { front: "It's always a pleasure to see you", back: "C'est toujours un plaisir de vous voir", challenge_type: "formal_greeting" }
          ];
        } else {
          return [
            { front: "Nice to meet you", back: "Ravi de vous rencontrer", challenge_type: "greeting" },
            { front: "See you soon", back: "À bientôt", challenge_type: "greeting" },
            { front: "Have a good day", back: "Bonne journée", challenge_type: "greeting" },
            { front: "Take care", back: "Prenez soin de vous", challenge_type: "greeting" },
            { front: "Good luck", back: "Bonne chance", challenge_type: "greeting" },
            { front: "Welcome", back: "Bienvenue", challenge_type: "greeting" }
          ];
        }
      }
      
      else if (topicLower.includes('food') || topicLower.includes('cooking') || topicLower.includes('restaurant')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "I\\'d like to make a reservation", back: "J\\'aimerais faire une réservation", challenge_type: "restaurant_formal" },
            { front: "Could I have the wine list?", back: "Pourriez-vous me donner la carte des vins ?", challenge_type: "restaurant_formal" },
            { front: "What do you recommend?", back: "Que me conseillez-vous ?", challenge_type: "restaurant_formal" },
            { front: "I'm allergic to shellfish", back: "Je suis allergique aux fruits de mer", challenge_type: "dietary_restriction" },
            { front: "Could we have separate checks?", back: "Pourrions-nous avoir des additions séparées ?", challenge_type: "restaurant_formal" },
            { front: "The meal was exquisite", back: "Le repas était exquis", challenge_type: "compliment" },
            { front: "I'm a vegetarian", back: "Je suis végétarien(ne)", challenge_type: "dietary_restriction" },
            { front: "Is this dish spicy?", back: "Ce plat est-il épicé ?", challenge_type: "food_inquiry" },
            { front: "Could I have the sauce on the side?", back: "Pourriez-vous servir la sauce à part ?", challenge_type: "special_request" },
            { front: "This wine pairs well with the dish", back: "Ce vin se marie bien avec le plat", challenge_type: "sophisticated_dining" }
          ];
        } else {
          return [
            { front: "I\\'m hungry", back: "J\\'ai faim", challenge_type: "basic_need" },
            { front: "The food is delicious", back: "La nourriture est délicieuse", challenge_type: "compliment" },
            { front: "Could I have the menu?", back: "Pourrais-je avoir le menu ?", challenge_type: "restaurant_basic" },
            { front: "I'll have the chicken", back: "Je prendrai le poulet", challenge_type: "ordering" },
            { front: "Check, please", back: "L'addition, s'il vous plaît", challenge_type: "restaurant_basic" },
            { front: "Is it fresh?", back: "Est-ce que c'est frais ?", challenge_type: "food_inquiry" }
          ];
        }
      }
      
      else if (topicLower.includes('travel') || topicLower.includes('transport')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "I need to change my flight", back: "Je dois modifier mon vol", challenge_type: "travel_issue" },
            { front: "Is there a delay?", back: "Y a-t-il un retard ?", challenge_type: "travel_inquiry" },
            { front: "Where is the departure gate?", back: "Où est la porte d'embarquement ?", challenge_type: "airport_navigation" },
            { front: "I'd like to upgrade to business class", back: "J'aimerais passer en classe affaires", challenge_type: "travel_request" },
            { front: "My luggage is missing", back: "Mes bagages ont disparu", challenge_type: "travel_problem" },
            { front: "Could you recommend a good hotel?", back: "Pourriez-vous me recommander un bon hôtel ?", challenge_type: "accommodation" },
            { front: "What's the best way to get to downtown?", back: "Quel est le meilleur moyen d'aller au centre-ville ?", challenge_type: "transportation" },
            { front: "I have a connecting flight", back: "J'ai une correspondance", challenge_type: "travel_logistics" }
          ];
        } else {
          return [
            { front: "Where is the train station?", back: "Où est la gare ?", challenge_type: "location" },
            { front: "How much is a ticket?", back: "Combien coûte un billet ?", challenge_type: "price_inquiry" },
            { front: "I'm lost", back: "Je suis perdu(e)", challenge_type: "help_needed" },
            { front: "Can you help me?", back: "Pouvez-vous m'aider ?", challenge_type: "help_request" },
            { front: "What time does it leave?", back: "À quelle heure est-ce que ça part ?", challenge_type: "schedule" },
            { front: "I need a taxi", back: "J'ai besoin d'un taxi", challenge_type: "transportation" }
          ];
        }
      }
      
      else if (topicLower.includes('family') || topicLower.includes('friend')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "We have a close-knit family", back: "Nous avons une famille très unie", challenge_type: "family_description" },
            { front: "My grandmother is very wise", back: "Ma grand-mère est très sage", challenge_type: "family_quality" },
            { front: "We gather for family reunions", back: "Nous nous réunissons pour les réunions de famille", challenge_type: "family_tradition" },
            { front: "My cousin is getting married", back: "Mon cousin se marie", challenge_type: "family_event" },
            { front: "She reminds me of my mother", back: "Elle me rappelle ma mère", challenge_type: "comparison" },
            { front: "We share the same values", back: "Nous partageons les mêmes valeurs", challenge_type: "relationship_depth" },
            { front: "Family comes first", back: "La famille passe avant tout", challenge_type: "family_values" },
            { front: "We've grown apart over the years", back: "Nous nous sommes éloignés au fil des années", challenge_type: "relationship_change" }
          ];
        } else {
          return [
            { front: "This is my family", back: "Voici ma famille", challenge_type: "introduction" },
            { front: "I love my parents", back: "J'aime mes parents", challenge_type: "affection" },
            { front: "My brother is funny", back: "Mon frère est drôle", challenge_type: "description" },
            { front: "We're good friends", back: "Nous sommes de bons amis", challenge_type: "friendship" },
            { front: "She's like a sister to me", back: "Elle est comme une sœur pour moi", challenge_type: "close_relationship" },
            { front: "My family is important", back: "Ma famille est importante", challenge_type: "values" }
          ];
        }
      }
      
      else if (topicLower.includes('work') || topicLower.includes('business')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "Let's schedule a meeting", back: "Programmons une réunion", challenge_type: "business_coordination" },
            { front: "I need to meet the deadline", back: "Je dois respecter la date limite", challenge_type: "work_pressure" },
            { front: "Could you review this proposal?", back: "Pourriez-vous examiner cette proposition ?", challenge_type: "professional_request" },
            { front: "We need to increase productivity", back: "Nous devons augmenter la productivité", challenge_type: "business_goal" },
            { front: "I'm working on a project", back: "Je travaille sur un projet", challenge_type: "work_activity" },
            { front: "The presentation went well", back: "La présentation s'est bien passée", challenge_type: "work_feedback" },
            { front: "We exceeded our targets", back: "Nous avons dépassé nos objectifs", challenge_type: "achievement" },
            { front: "I'm responsible for this department", back: "Je suis responsable de ce département", challenge_type: "leadership" }
          ];
        } else {
          return [
            { front: "I work in an office", back: "Je travaille dans un bureau", challenge_type: "work_location" },
            { front: "My job is interesting", back: "Mon travail est intéressant", challenge_type: "job_opinion" },
            { front: "I start work at 9 AM", back: "Je commence le travail à 9 heures", challenge_type: "schedule" },
            { front: "I have a meeting", back: "J'ai une réunion", challenge_type: "work_activity" },
            { front: "My boss is nice", back: "Mon patron est gentil", challenge_type: "workplace_relationship" },
            { front: "I need a break", back: "J'ai besoin d'une pause", challenge_type: "work_need" }
          ];
        }
      }
      
      else if (topicLower.includes('shopping')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "Do you offer a warranty?", back: "Offrez-vous une garantie ?", challenge_type: "purchase_inquiry" },
            { front: "Is there a return policy?", back: "Y a-t-il une politique de retour ?", challenge_type: "purchase_policy" },
            { front: "Could I get a discount?", back: "Pourrais-je avoir une réduction ?", challenge_type: "negotiation" },
            { front: "I'm comparing prices", back: "Je compare les prix", challenge_type: "shopping_strategy" },
            { front: "This is overpriced", back: "C'est trop cher", challenge_type: "price_opinion" },
            { front: "Do you have it in stock?", back: "L'avez-vous en stock ?", challenge_type: "availability" },
            { front: "I'd like to speak to the manager", back: "J'aimerais parler au directeur", challenge_type: "service_escalation" },
            { front: "Could you gift wrap this?", back: "Pourriez-vous emballer ceci comme cadeau ?", challenge_type: "special_service" }
          ];
        } else {
          return [
            { front: "How much does this cost?", back: "Combien ça coûte ?", challenge_type: "price_inquiry" },
            { front: "I'd like to buy this", back: "J'aimerais acheter ceci", challenge_type: "purchase_intent" },
            { front: "Do you have this in blue?", back: "L'avez-vous en bleu ?", challenge_type: "color_option" },
            { front: "Where can I pay?", back: "Où puis-je payer ?", challenge_type: "payment_location" },
            { front: "It's too expensive", back: "C'est trop cher", challenge_type: "price_reaction" },
            { front: "Thank you for your help", back: "Merci pour votre aide", challenge_type: "gratitude" }
          ];
        }
      }
      
      else if (topicLower.includes('house') || topicLower.includes('home')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "I'm looking for an apartment to rent", back: "Je cherche un appartement à louer", challenge_type: "housing_search" },
            { front: "What's included in the rent?", back: "Qu'est-ce qui est inclus dans le loyer ?", challenge_type: "rental_inquiry" },
            { front: "The heating isn't working", back: "Le chauffage ne marche pas", challenge_type: "maintenance_issue" },
            { front: "Could you fix the plumbing?", back: "Pourriez-vous réparer la plomberie ?", challenge_type: "repair_request" },
            { front: "I need to redecorate", back: "Je dois redécorer", challenge_type: "home_improvement" },
            { front: "The neighborhood is quiet", back: "Le quartier est calme", challenge_type: "area_description" },
            { front: "We're having the house renovated", back: "Nous faisons rénover la maison", challenge_type: "major_renovation" },
            { front: "The mortgage is affordable", back: "L'hypothèque est abordable", challenge_type: "financial_aspect" }
          ];
        } else {
          return [
            { front: "This is my house", back: "Voici ma maison", challenge_type: "home_presentation" },
            { front: "My room is upstairs", back: "Ma chambre est à l'étage", challenge_type: "location_description" },
            { front: "The kitchen is modern", back: "La cuisine est moderne", challenge_type: "room_description" },
            { front: "I live with my family", back: "Je vis avec ma famille", challenge_type: "living_situation" },
            { front: "The garden is beautiful", back: "Le jardin est beau", challenge_type: "outdoor_space" },
            { front: "Welcome to my home", back: "Bienvenue chez moi", challenge_type: "hospitality" }
          ];
        }
      }
      
      // Add more topic-specific challenges for other topics...
      else if (topicLower.includes('health') || topicLower.includes('body')) {
        if (difficultyLevel.toLowerCase() === 'advanced') {
          return [
            { front: "I have an appointment with a specialist", back: "J'ai un rendez-vous avec un spécialiste", challenge_type: "medical_appointment" },
            { front: "I'm allergic to penicillin", back: "Je suis allergique à la pénicilline", challenge_type: "medical_allergy" },
            { front: "I need a prescription refill", back: "J'ai besoin d'un renouvellement d'ordonnance", challenge_type: "medication" },
            { front: "The symptoms have worsened", back: "Les symptômes se sont aggravés", challenge_type: "medical_condition" },
            { front: "I'd like a second opinion", back: "J'aimerais un deuxième avis", challenge_type: "medical_consultation" },
            { front: "How long will the recovery take?", back: "Combien de temps prendra la guérison ?", challenge_type: "recovery_inquiry" },
            { front: "I need to schedule surgery", back: "Je dois programmer une opération", challenge_type: "surgical_procedure" },
            { front: "My insurance covers this treatment", back: "Mon assurance couvre ce traitement", challenge_type: "insurance" }
          ];
        } else {
          return [
            { front: "I don't feel well", back: "Je ne me sens pas bien", challenge_type: "health_complaint" },
            { front: "My head hurts", back: "J'ai mal à la tête", challenge_type: "pain_description" },
            { front: "I need to see a doctor", back: "Je dois voir un médecin", challenge_type: "medical_need" },
            { front: "Where is the hospital?", back: "Où est l'hôpital ?", challenge_type: "location_inquiry" },
            { front: "I'm feeling better", back: "Je me sens mieux", challenge_type: "improvement" },
            { front: "Take this medicine", back: "Prenez ce médicament", challenge_type: "medical_instruction" }
          ];
        }
      }
    }
    
    // Fallback for other languages or topics - return generic advanced challenges
    return [
      { front: "Break the ice", back: getIdiomTranslation("break the ice", lang), challenge_type: "idiom" },
      { front: "It's raining cats and dogs", back: getIdiomTranslation("heavy rain", lang), challenge_type: "idiom" },
      { front: "Hit the nail on the head", back: getIdiomTranslation("exactly right", lang), challenge_type: "idiom" },
      { front: "Nevertheless", back: getComplexTranslation("nevertheless", lang), challenge_type: "complex" },
      { front: "Furthermore", back: getComplexTranslation("furthermore", lang), challenge_type: "complex" },
      { front: "Consequently", back: getComplexTranslation("consequently", lang), challenge_type: "complex" },
      { front: "Collaboration", back: getProfessionalTranslation("collaboration", lang), challenge_type: "professional" },
      { front: "Innovation", back: getProfessionalTranslation("innovation", lang), challenge_type: "professional" },
      { front: "Efficiency", back: getProfessionalTranslation("efficiency", lang), challenge_type: "professional" }
    ];
  };

  // Translation helpers for challenges
  const getIdiomTranslation = (idiom: string, lang: string): string => {
    const idioms: { [key: string]: { [key: string]: string } } = {
      french: {
        "break the ice": "briser la glace",
        "heavy rain": "il pleut des cordes",
        "exactly right": "mettre dans le mille"
      },
      spanish: {
        "break the ice": "romper el hielo",
        "heavy rain": "llueve a cántaros",
        "exactly right": "dar en el clavo"
      },
      german: {
        "break the ice": "das Eis brechen",
        "heavy rain": "es regnet Bindfäden",
        "exactly right": "den Nagel auf den Kopf treffen"
      },
      italian: {
        "break the ice": "rompere il ghiaccio",
        "heavy rain": "piove a catinelle",
        "exactly right": "centrare il bersaglio"
      }
    };
    
    return idioms[lang.toLowerCase()]?.[idiom] || `${idiom} (${lang} idiom)`;
  };

  const getComplexTranslation = (word: string, lang: string): string => {
    const complex: { [key: string]: { [key: string]: string } } = {
      french: { "nevertheless": "néanmoins", "furthermore": "de plus", "consequently": "par conséquent" },
      spanish: { "nevertheless": "sin embargo", "furthermore": "además", "consequently": "por consiguiente" },
      german: { "nevertheless": "trotzdem", "furthermore": "außerdem", "consequently": "folglich" },
      italian: { "nevertheless": "tuttavia", "furthermore": "inoltre", "consequently": "di conseguenza" }
    };
    
    return complex[lang.toLowerCase()]?.[word] || `${word} (${lang})`;
  };

  const getProfessionalTranslation = (word: string, lang: string): string => {
    const professional: { [key: string]: { [key: string]: string } } = {
      french: { "collaboration": "collaboration", "innovation": "innovation", "efficiency": "efficacité" },
      spanish: { "collaboration": "colaboración", "innovation": "innovación", "efficiency": "eficiencia" },
      german: { "collaboration": "zusammenarbeit", "innovation": "innovation", "efficiency": "effizienz" },
      italian: { "collaboration": "collaborazione", "innovation": "innovazione", "efficiency": "efficienza" }
    };
    
    return professional[lang.toLowerCase()]?.[word] || `${word} (${lang})`;
  };

  // Define all achievements
  const achievementDefinitions = [
    // Streak Achievements
    {
      id: 'first_study',
      name: 'First Steps',
      description: 'Complete your first study session',
      icon: '🎯',
      category: 'Getting Started',
      rarity: 'bronze' as const,
      maxProgress: 1,
      condition: (stats: typeof userStats) => stats.totalStudySessions >= 1
    },
    {
      id: 'streak_3',
      name: 'Building Momentum',
      description: 'Study for 3 days in a row',
      icon: '🔥',
      category: 'Streaks',
      rarity: 'bronze' as const,
      maxProgress: 3,
      condition: (stats: typeof userStats) => stats.currentStreak >= 3
    },
    {
      id: 'streak_7',
      name: 'Week Warrior',
      description: 'Study for 7 days in a row',
      icon: '⚡',
      category: 'Streaks',
      rarity: 'silver' as const,
      maxProgress: 7,
      condition: (stats: typeof userStats) => stats.currentStreak >= 7
    },
    {
      id: 'streak_30',
      name: 'Dedication Master',
      description: 'Study for 30 days in a row',
      icon: '👑',
      category: 'Streaks',
      rarity: 'gold' as const,
      maxProgress: 30,
      condition: (stats: typeof userStats) => stats.currentStreak >= 30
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
      condition: (stats: typeof userStats) => stats.cardsCompleted >= 10
    },
    {
      id: 'cards_100',
      name: 'Studying Strong',
      description: 'Complete 100 flashcards',
      icon: '💪',
      category: 'Progress',
      rarity: 'silver' as const,
      maxProgress: 100,
      condition: (stats: typeof userStats) => stats.cardsCompleted >= 100
    },
    {
      id: 'cards_500',
      name: 'Knowledge Seeker',
      description: 'Complete 500 flashcards',
      icon: '🧠',
      category: 'Progress',
      rarity: 'gold' as const,
      maxProgress: 500,
      condition: (stats: typeof userStats) => stats.cardsCompleted >= 500
    },
    {
      id: 'cards_1000',
      name: 'Master Scholar',
      description: 'Complete 1000 flashcards',
      icon: '🏆',
      category: 'Progress',
      rarity: 'platinum' as const,
      maxProgress: 1000,
      condition: (stats: typeof userStats) => stats.cardsCompleted >= 1000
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
      condition: (stats: typeof userStats) => stats.languagesStudied.size >= 3
    },
    {
      id: 'polyglot_5',
      name: 'Language Explorer',
      description: 'Study 5 different languages',
      icon: '🗺️',
      category: 'Languages',
      rarity: 'gold' as const,
      maxProgress: 5,
      condition: (stats: typeof userStats) => stats.languagesStudied.size >= 5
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
      condition: (stats: typeof userStats) => stats.perfectSessions >= 1
    },
    {
      id: 'perfect_10',
      name: 'Consistency Expert',
      description: 'Complete 10 perfect study sessions',
      icon: '💎',
      category: 'Excellence',
      rarity: 'gold' as const,
      maxProgress: 10,
      condition: (stats: typeof userStats) => stats.perfectSessions >= 10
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
      condition: (stats: typeof userStats) => stats.topicsStudied.size >= 5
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
      condition: (stats: typeof userStats) => stats.difficultiesCompleted.size >= 3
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

  // Handle card flip with animation (single card mode)
  const handleCardFlip = useCallback(() => {
    if (isFlipping) return; // Prevent multiple flips
    
    setIsFlipping(true);
    
    // After half the animation, toggle the card content
    setTimeout(() => {
      const newFlipped = new Set(flippedCards);
      if (newFlipped.has(currentCardIndex)) {
        newFlipped.delete(currentCardIndex);
      } else {
        newFlipped.add(currentCardIndex);
      }
      setFlippedCards(newFlipped);
    }, 150); // Half of the 300ms animation
    
    // Reset animation state
    setTimeout(() => {
      setIsFlipping(false);
    }, 300);
  }, [isFlipping, flippedCards, currentCardIndex]);

  // Handle grid card flip with animation
  const handleGridCardFlip = (index: number) => {
    if (flippingGridCard === index) return; // Prevent multiple flips
    
    setFlippingGridCard(index);
    
    // After half the animation, toggle the card content
    setTimeout(() => {
      const newFlipped = new Set(flippedCards);
      if (newFlipped.has(index)) {
        newFlipped.delete(index);
      } else {
        newFlipped.add(index);
      }
      setFlippedCards(newFlipped);
    }, 150);
    
    // Reset animation state
    setTimeout(() => {
      setFlippingGridCard(null);
    }, 300);
  };

  // Keyboard shortcuts for single card mode
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (!showFlashcards || studyMode !== 'single') return;
      
      switch(e.key) {
        case ' ':
        case 'f':
          e.preventDefault(); // Prevent page scroll
          // Trigger flip animation
          handleCardFlip();
          break;
        case 'ArrowLeft':
        case 'h':
          e.preventDefault();
          if (currentCardIndex > 0) {
            setCurrentCardIndex(currentCardIndex - 1);
            setFlippedCards(new Set());
          }
          break;
        case 'ArrowRight':
        case 'l':
          e.preventDefault();
          if (currentCardIndex < shuffledCards.length - 1) {
            setCurrentCardIndex(currentCardIndex + 1);
            setFlippedCards(new Set());
          }
          break;
        case '1':
          e.preventDefault();
          if (flippedCards.has(currentCardIndex)) {
            // Need practice
            setStudyProgress(prev => ({ ...prev, total: prev.total + 1 }));
            if (currentCardIndex < shuffledCards.length - 1) {
              setCurrentCardIndex(currentCardIndex + 1);
              setFlippedCards(new Set());
            }
          }
          break;
        case '2':
          e.preventDefault();
          if (flippedCards.has(currentCardIndex)) {
            // Got it!
            setStudyProgress(prev => ({ 
              correct: prev.correct + 1, 
              total: prev.total + 1 
            }));
            setMasteredCards(prev => new Set([...prev, shuffledCards[currentCardIndex].originalIndex]));
            
            if (currentCardIndex < shuffledCards.length - 1) {
              setCurrentCardIndex(currentCardIndex + 1);
              setFlippedCards(new Set());
            }
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showFlashcards, studyMode, currentCardIndex, flippedCards, shuffledCards, handleCardFlip]);

  const handleSubmit = async (difficultyOverride?: string) => {
    // Use the override if provided, otherwise use the state
    const currentDifficulty = difficultyOverride || difficulty;
    
    // Prevent rapid requests (minimum 3 seconds between requests)
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < 3000) {
      setError('Please wait a moment before generating new flashcards.');
      return;
    }

    setIsGenerating(true);
    setError(''); // Clear any previous errors
    setShowFlashcards(false); // Hide any previous flashcards
    setLastRequestTime(now);
    
    try {
      // Here we'll make an API call to generate flashcards
      console.log('Starting flashcard generation...');
      console.log('Parameters:', { language, topic, level: currentDifficulty });
      
      if (!language || !topic || !currentDifficulty) {
        setError('Please select a language, topic, and difficulty level');
        setIsGenerating(false);
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch('/api/generate-flashcards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ language, topic, level: currentDifficulty }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate flashcards');
      }

      setFlashcards(data.flashcards);
      setShowFlashcards(true);
      // Create shuffled version for single card mode
      const shuffled = data.flashcards.map((card: { front: string; back: string }, index: number) => ({
        ...card,
        originalIndex: index
      })).sort(() => Math.random() - 0.5);
      setShuffledCards(shuffled);
      setCurrentCardIndex(0);
      setMasteredCards(new Set());
      setStudyProgress({ correct: 0, total: 0 });
      
      // Track study session start for achievements
      const newStats = {
        ...userStats,
        totalStudySessions: userStats.totalStudySessions + 1,
        languagesStudied: new Set([...userStats.languagesStudied, language]),
        topicsStudied: new Set([...userStats.topicsStudied, topic]),
        difficultiesCompleted: new Set([...userStats.difficultiesCompleted, currentDifficulty || difficulty])
      };
      
      setUserStats(newStats);
      
      // Check for new achievements (like "First Steps")
      const updatedAchievements = checkAndUnlockAchievements(newStats);
      setAchievements(updatedAchievements);
      
      // Update achievement count
      newStats.achievementsUnlocked = updatedAchievements.filter(a => a.unlocked).length;
      
      // Save updated stats and achievements
      saveAchievementsAndStats(newStats, updatedAchievements);
      
      // Show notice if using fallback content
      if (data.notice) {
        setError(data.notice);
        // Clear the notice after 8 seconds
        setTimeout(() => setError(''), 8000);
      }
    } catch (error) {
      console.error('Error generating flashcards:', error);
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          setError('Request timed out. Please try again after a few moments.');
        } else {
          setError(`Error: ${error.message}`);
        }
      } else {
        setError('Failed to generate flashcards. Please try again.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '{}');
    const user = users[email];

    if (!user) {
      setError('No account found with this email. Please sign up.');
      return;
    }

    if (user.password !== password) {
      setError('Incorrect password');
      return;
    }

    setIsLoggedIn(true);
    setShowWelcome(true);
    setSelectedQuote(motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);
    setTimeout(() => {
      setShowWelcome(false);
    }, 5000);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password || !confirmPassword || !name) {
      setError('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '{}');
    
    if (users[email]) {
      setError('An account with this email already exists');
      return;
    }

    users[email] = {
      name,
      password,
      createdAt: new Date().toISOString()
    };

    localStorage.setItem('users', JSON.stringify(users));
    setIsLoggedIn(true);
    setShowWelcome(true);
    setSelectedQuote(motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);
    setTimeout(() => {
      setShowWelcome(false);
    }, 5000);
  };

  const toggleSignUp = () => {
    setIsSignUp(!isSignUp);
    setError('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setShowLoginPage(false);
    setStep(1);
    setLanguage('');
    setTopic('');
    setDifficulty('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setError('');
  };

  // Load saved profile on component mount
  useEffect(() => {
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      try {
        const profile = JSON.parse(savedProfile);
        setUserProfile(profile);
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    }

    // Load saved achievements and stats
    const loadAchievementsAndStats = () => {
      try {
        const savedStats = localStorage.getItem('userStats');
        const savedAchievements = localStorage.getItem('achievements');
        
        if (savedStats) {
          const stats = JSON.parse(savedStats);
          // Convert Set objects back from arrays
          stats.languagesStudied = new Set(stats.languagesStudied || []);
          stats.topicsStudied = new Set(stats.topicsStudied || []);
          stats.difficultiesCompleted = new Set(stats.difficultiesCompleted || []);
          stats.lastStudyDate = stats.lastStudyDate ? new Date(stats.lastStudyDate) : null;
          setUserStats(stats);
        }
        
        if (savedAchievements) {
          const savedAchievementData = JSON.parse(savedAchievements);
          // Restore achievements with proper condition functions
          const restoredAchievements = achievementDefinitions.map(def => {
            const saved = savedAchievementData.find((a: { id: string; unlocked: boolean; progress: number; unlockedAt?: string }) => a.id === def.id);
            if (saved) {
              return {
                ...def, // This includes the condition function
                unlocked: saved.unlocked,
                progress: saved.progress,
                unlockedAt: saved.unlockedAt ? new Date(saved.unlockedAt) : undefined
              };
            }
            return {
              ...def,
              unlocked: false,
              progress: 0
            };
          });
          setAchievements(restoredAchievements);
        } else {
          const initialAchievements = achievementDefinitions.map(def => ({
            ...def,
            unlocked: false,
            progress: 0
          }));
          setAchievements(initialAchievements);
        }
      } catch (error) {
        console.error('Error loading achievements:', error);
        const initialAchievements = achievementDefinitions.map(def => ({
          ...def,
          unlocked: false,
          progress: 0
        }));
        setAchievements(initialAchievements);
      }
    };

    loadAchievementsAndStats();
  }, [achievementDefinitions]);

  // Achievement functions



  const saveAchievementsAndStats = (newStats: typeof userStats, newAchievements?: typeof achievements) => {
    try {
      // Save stats (convert Sets to arrays for JSON)
      const statsToSave = {
        ...newStats,
        languagesStudied: Array.from(newStats.languagesStudied),
        topicsStudied: Array.from(newStats.topicsStudied),
        difficultiesCompleted: Array.from(newStats.difficultiesCompleted)
      };
      localStorage.setItem('userStats', JSON.stringify(statsToSave));
      
      // Save achievements if provided
      if (newAchievements) {
        // Save only serializable data (exclude condition functions)
        const serializableAchievements = newAchievements.map((achievement: typeof achievements[0]) => ({
          id: achievement.id,
          name: achievement.name,
          description: achievement.description,
          rarity: achievement.rarity,
          icon: achievement.icon,
          maxProgress: achievement.maxProgress,
          unlocked: achievement.unlocked,
          progress: achievement.progress,
          unlockedAt: achievement.unlockedAt
        }));
        localStorage.setItem('achievements', JSON.stringify(serializableAchievements));
      }
    } catch (error) {
      console.error('Error saving achievements:', error);
    }
  };

  const saveAchievements = (newAchievements: typeof achievements) => {
    try {
      // Save only serializable data (exclude condition functions)
      const serializableAchievements = newAchievements.map((achievement: typeof achievements[0]) => ({
        id: achievement.id,
        name: achievement.name,
        description: achievement.description,
        rarity: achievement.rarity,
        icon: achievement.icon,
        maxProgress: achievement.maxProgress,
        unlocked: achievement.unlocked,
        progress: achievement.progress,
        unlockedAt: achievement.unlockedAt
      }));
      localStorage.setItem('achievements', JSON.stringify(serializableAchievements));
    } catch (error) {
      console.error('Error saving achievements:', error);
    }
  };

  const updateStreak = () => {
    const today = new Date();
    const lastStudy = userStats.lastStudyDate;
    
    let newStreak = 1;
    
    if (lastStudy) {
      const diffTime = Math.abs(today.getTime() - lastStudy.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        // Consecutive day
        newStreak = userStats.currentStreak + 1;
      } else if (diffDays === 0) {
        // Same day
        newStreak = userStats.currentStreak;
      } else {
        // Streak broken
        newStreak = 1;
      }
    }
    
    return {
      currentStreak: newStreak,
      longestStreak: Math.max(newStreak, userStats.longestStreak),
      lastStudyDate: today
    };
  };

  const checkAndUnlockAchievements = (newStats: typeof userStats) => {
    const newlyUnlocked: string[] = [];
    
    const updatedAchievements = achievements.map(achievement => {
      if (!achievement.unlocked && achievement.condition(newStats)) {
        newlyUnlocked.push(achievement.id);
        return {
          ...achievement,
          unlocked: true,
          unlockedAt: new Date(),
          progress: achievement.maxProgress
        };
      } else if (!achievement.unlocked) {
        // Update progress for locked achievements
        let progress = 0;
        switch (achievement.id) {
          case 'cards_10':
          case 'cards_100':
          case 'cards_500':
          case 'cards_1000':
            progress = Math.min(newStats.cardsCompleted, achievement.maxProgress);
            break;
          case 'streak_3':
          case 'streak_7':
          case 'streak_30':
            progress = Math.min(newStats.currentStreak, achievement.maxProgress);
            break;
          case 'polyglot_3':
          case 'polyglot_5':
            progress = Math.min(newStats.languagesStudied.size, achievement.maxProgress);
            break;
          case 'perfect_1':
          case 'perfect_10':
            progress = Math.min(newStats.perfectSessions, achievement.maxProgress);
            break;
          case 'explorer':
            progress = Math.min(newStats.topicsStudied.size, achievement.maxProgress);
            break;
          case 'challenger':
            progress = Math.min(newStats.difficultiesCompleted.size, achievement.maxProgress);
            break;
          default:
            progress = achievement.progress;
        }
        
        return {
          ...achievement,
          progress
        };
      }
      return achievement;
    });
    
    if (newlyUnlocked.length > 0) {
      setNewlyUnlockedAchievements(prev => [...prev, ...newlyUnlocked]);
      // Auto-clear notifications after 5 seconds
      setTimeout(() => {
        setNewlyUnlockedAchievements(prev => prev.filter(id => !newlyUnlocked.includes(id)));
      }, 5000);
    }
    
    return updatedAchievements;
  };

  const updateUserStats = (studyData: {
    cardsCompleted: number;
    language: string;
    topic: string;
    difficulty: string;
    accuracy: number;
  }) => {
    const streakUpdate = updateStreak();
    
    const newStats = {
      ...userStats,
      ...streakUpdate,
      totalStudySessions: userStats.totalStudySessions + 1,
      cardsCompleted: userStats.cardsCompleted + studyData.cardsCompleted,
      perfectSessions: studyData.accuracy === 100 ? userStats.perfectSessions + 1 : userStats.perfectSessions,
      languagesStudied: new Set([...userStats.languagesStudied, studyData.language]),
      topicsStudied: new Set([...userStats.topicsStudied, studyData.topic]),
      difficultiesCompleted: new Set([...userStats.difficultiesCompleted, studyData.difficulty]),
      averageAccuracy: ((userStats.averageAccuracy * userStats.totalStudySessions) + studyData.accuracy) / (userStats.totalStudySessions + 1)
    };
    
    setUserStats(newStats);
    
    // Check for new achievements
    const updatedAchievements = checkAndUnlockAchievements(newStats);
    setAchievements(updatedAchievements);
    
    // Update achievement count
    newStats.achievementsUnlocked = updatedAchievements.filter(a => a.unlocked).length;
    
    // Save everything
    saveAchievementsAndStats(newStats, updatedAchievements);
    
    return newStats;
  };

  // Complete a study session and update achievements
  const completeStudySession = () => {
    if (!language || !topic || !difficulty || studyProgress.total === 0) return;
    
    const accuracy = studyProgress.total > 0 ? (studyProgress.correct / studyProgress.total) * 100 : 0;
    
    // Check for challenge eligibility (High accuracy in any difficulty level)
    if (accuracy >= 85 && studyProgress.total >= 6) {
      // setChallengeEligible(true); // Currently unused
      setTimeout(() => {
        setShowChallengeModal(true);
      }, 1500); // Show challenge after a brief delay
    }
    
    const sessionData = {
      cardsCompleted: masteredCards.size,
      language: language,
      topic: topic,
      difficulty: difficulty,
      accuracy: accuracy
    };
    
    // Update stats with final session data
    updateUserStats(sessionData);
  };

  // Track individual card completion for achievements
  const trackCardCompletion = () => {
    if (!language || !topic || !difficulty) return;
    
    // Update card completion count
    const newStats = {
      ...userStats,
      cardsCompleted: userStats.cardsCompleted + 1,
      languagesStudied: new Set([...userStats.languagesStudied, language]),
      topicsStudied: new Set([...userStats.topicsStudied, topic]),
      difficultiesCompleted: new Set([...userStats.difficultiesCompleted, difficulty])
    };
    
    setUserStats(newStats);
    
    // Check for new achievements based on cards completed
    const updatedAchievements = checkAndUnlockAchievements(newStats);
    setAchievements(updatedAchievements);
    
    // Update achievement count
    newStats.achievementsUnlocked = updatedAchievements.filter(a => a.unlocked).length;
    
    // Save updated stats and achievements
    saveAchievementsAndStats(newStats, updatedAchievements);
  };

  return (
    <div className="min-h-screen">
      {!showLoginPage ? (
        <div className="min-h-screen bg-gradient-to-br from-blue-400 to-blue-500 p-8">
          <div className="absolute top-4 right-4 z-50">
            <button
              onClick={() => setShowLoginPage(true)}
              className="px-6 py-3 bg-white/90 hover:bg-white text-blue-600 font-semibold rounded-full shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm"
            >
              Login
            </button>
          </div>
          <main className="max-w-6xl mx-auto pt-12">
            <h1 className="text-7xl font-bold text-white mb-12 text-center drop-shadow-lg animate-fade-in">
              WELCOME TO YOUR AI<br />POWERED<br />STUDY BUDDY!
            </h1>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-16 animate-float max-w-4xl mx-auto">
              {[
                { text: "FLASHCARDS", icon: "🎴" },
                { text: "VOCABULARY", icon: "📚" },
                { text: "GRAMMAR", icon: "✍️" },
                { text: "CONVERSATIONS", icon: "💭" },
                { text: "TRANSLATIONS", icon: "🌐" },
                { text: "PROGRESS", icon: "📈" },
              ].map((item, index) => (
                <div
                  key={index}
                  className="group relative bg-pink-200/90 backdrop-blur-sm p-4 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-1 transition-all duration-300 cursor-pointer animate-slide-up aspect-square flex flex-col justify-center items-center"
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  <div className="text-sm md:text-base font-bold text-blue-900 group-hover:scale-105 transition-transform duration-300 text-center leading-tight">
                    {item.text}
                  </div>
                  <div className="absolute -top-2 -right-2 text-xl md:text-2xl transform rotate-12 group-hover:rotate-0 transition-transform duration-300">
                    {item.icon}
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>
      ) : (
        <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 p-8 pt-12">
          <main className="max-w-4xl mx-auto relative pt-12">
            {isLoggedIn && !showWelcome && (
              <div className="absolute top-0 right-0 z-50 flex gap-3">
                {(language && topic && difficulty) && (
                  <button
                    onClick={async () => {
                      await generateChallengeCards();
                      setShowChallengeModal(true);
                    }}
                    className="px-4 py-2 text-purple-600 hover:text-purple-800 flex items-center gap-2 rounded-lg hover:bg-white/50 backdrop-blur-sm transition-all duration-300 border border-purple-100 shadow-sm hover:shadow-md"
                  >
                    <span className="text-lg">🏆</span>
                    {difficulty} Challenge
                  </button>
                )}
                <button
                  onClick={() => setShowProfileModal(true)}
                  className="px-4 py-2 text-indigo-600 hover:text-indigo-800 flex items-center gap-2 rounded-lg hover:bg-white/50 backdrop-blur-sm transition-all duration-300 border border-indigo-100 shadow-sm hover:shadow-md"
                >
                  <span className="text-lg">{userProfile.avatar}</span>
                  Profile
                </button>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-indigo-600 hover:text-indigo-800 flex items-center gap-2 rounded-lg hover:bg-white/50 backdrop-blur-sm transition-all duration-300 border border-indigo-100 shadow-sm hover:shadow-md"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1zm7.707 3.293a1 1 0 010 1.414L9.414 9H17a1 1 0 110 2H9.414l1.293 1.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Logout
                </button>
              </div>
            )}            <div className="text-center mb-12 mt-4">
              {(!language || step === 1) && (
                <>
                  <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-4 drop-shadow-sm">
                    AI Language Flashcards
                  </h1>
                  <p className="text-xl text-indigo-600/80 font-medium">
                    Let AI create personalized flashcards for your language learning journey
                  </p>
                </>
              )}
            </div>

            {showWelcome && (
              <div className="fixed inset-0 bg-gradient-to-br from-indigo-900/20 via-purple-900/20 to-pink-900/20 backdrop-blur-md flex items-center justify-center z-50 animate-fade-in">
                <div className="relative bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/30 p-12 max-w-3xl mx-4 transform scale-110 animate-scale-in">
                  {/* Decorative background elements */}
                  <div className="absolute -top-20 -left-20 w-40 h-40 bg-gradient-to-br from-indigo-400/30 to-purple-400/30 rounded-full blur-3xl animate-float"></div>
                  <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-gradient-to-br from-pink-400/30 to-purple-400/30 rounded-full blur-2xl animate-float" style={{ animationDelay: '1s' }}></div>
                  
                  {/* Welcome icon */}
                  <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-6 shadow-xl animate-bounce-slow">
                      <span className="text-4xl">🎉</span>
                    </div>
                    <h2 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-2 animate-welcome">
                      Welcome Back!
                    </h2>
                    <p className="text-lg text-gray-600 font-medium">
                      Hello, {name || email} ✨
                    </p>
                  </div>
                  
                  {/* Quote container */}
                  <div className="relative bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-2xl p-8 border border-indigo-100 shadow-inner animate-slide-up">
                    {/* Quote icon */}
                    <div className="absolute -top-4 left-6 w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">&ldquo;</span>
                    </div>
                    
                    {/* Quote text */}
                    <div className="pt-4">
                      <blockquote className="text-2xl text-gray-800 font-medium leading-relaxed text-center italic mb-6">
                        &ldquo;{selectedQuote.quote}&rdquo;
                      </blockquote>
                      
                      {/* Author */}
                      <div className="text-right">
                        <cite className="text-lg text-indigo-600 font-semibold not-italic">
                          — {selectedQuote.author}
                        </cite>
                      </div>
                    </div>
                    
                    {/* Decorative corner elements */}
                    <div className="absolute top-4 right-4 w-3 h-3 bg-gradient-to-br from-indigo-200 to-purple-200 rounded-full opacity-60"></div>
                    <div className="absolute bottom-4 left-4 w-2 h-2 bg-gradient-to-br from-purple-200 to-pink-200 rounded-full opacity-60"></div>
                  </div>
                  
                  {/* Progress indicator */}
                  <div className="mt-8 text-center">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/70 rounded-full text-sm text-gray-600 shadow-sm border border-gray-200">
                      <div className="w-2 h-2 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full animate-pulse"></div>
                      <span>Starting your learning journey...</span>
                    </div>
                  </div>
                  
                  {/* Subtle shine effect */}
                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-0 animate-shine-delayed pointer-events-none"></div>
                </div>
              </div>
            )}

            {!isLoggedIn ? (
              <div className="flex items-center justify-center min-h-[80vh]">
                <div className="relative max-w-lg w-full">
                  {/* Decorative background elements */}
                  <div className="absolute -top-16 -left-16 w-32 h-32 bg-gradient-to-br from-indigo-400/30 to-purple-400/30 rounded-full blur-2xl animate-float"></div>
                  <div className="absolute -bottom-12 -right-12 w-28 h-28 bg-gradient-to-br from-pink-400/30 to-indigo-400/30 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }}></div>
                  
                  {/* Main login card */}
                  <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 overflow-hidden">
                    {/* Header section with gradient */}
                    <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-8 text-center relative overflow-hidden">
                    {/* Animated background pattern */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"></div>
                    <div className="absolute top-0 left-0 w-full h-full">
                      <div className="absolute top-4 left-4 w-8 h-8 border border-white/30 rounded-full animate-pulse"></div>
                      <div className="absolute top-8 right-8 w-6 h-6 border border-white/20 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
                      <div className="absolute bottom-6 left-1/3 w-4 h-4 border border-white/20 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                    </div>
                    
                    <div className="relative z-10">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full mb-4 animate-bounce-slow">
                        <span className="text-3xl">{isSignUp ? '🌟' : '👋'}</span>
                      </div>
                      <h2 className="text-3xl font-bold text-white mb-2 drop-shadow-sm">
                        {isSignUp ? 'Join Studdy Buddy' : 'Welcome Back!'}
                      </h2>
                      <p className="text-white/90 text-sm font-medium">
                        {isSignUp ? 'Start your language learning journey' : 'Continue your learning adventure'}
                      </p>
                    </div>
                  </div>

                  {/* Form section */}
                  <div className="p-8">
                    {error && (
                      <div className={`mb-6 p-4 rounded-2xl text-sm font-medium border-2 animate-shake ${
                        error.includes('Rate limit') || error.includes('sample flashcards') || error.includes('wait a moment')
                          ? 'bg-gradient-to-br from-amber-50 to-yellow-50 text-amber-800 border-amber-200'
                          : 'bg-gradient-to-br from-red-50 to-rose-50 text-red-700 border-red-200'
                      }`}>
                        <div className="flex items-center gap-3">
                          <span className="text-lg">
                            {error.includes('Rate limit') || error.includes('sample flashcards') ? '⏳' : '⚠️'}
                          </span>
                          <span>{error}</span>
                        </div>
                      </div>
                    )}

                    <form onSubmit={isSignUp ? handleSignUp : handleLogin} className="space-y-6">
                      {isSignUp && (
                        <div className="group">
                          <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                            <span className="text-indigo-500">👤</span>
                            Full Name
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              id="name"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              className="w-full p-4 border-2 border-gray-200 rounded-2xl text-gray-800 bg-gray-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-300 transition-all duration-300 placeholder-gray-400 group-hover:border-indigo-200"
                              placeholder="Enter your full name"
                              required
                            />
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-500/5 to-purple-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                          </div>
                        </div>
                      )}
                      
                      <div className="group">
                        <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                          <span className="text-purple-500">📧</span>
                          Email Address
                        </label>
                        <div className="relative">
                          <input
                            type="email"
                            id="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full p-4 border-2 border-gray-200 rounded-2xl text-gray-800 bg-gray-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-300 transition-all duration-300 placeholder-gray-400 group-hover:border-indigo-200"
                            placeholder="Enter your email address"
                            required
                          />
                          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-500/5 to-purple-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                        </div>
                      </div>

                      <div className="group">
                        <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                          <span className="text-pink-500">🔐</span>
                          Password
                        </label>
                        <div className="relative">
                          <input
                            type="password"
                            id="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full p-4 border-2 border-gray-200 rounded-2xl text-gray-800 bg-gray-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-300 transition-all duration-300 placeholder-gray-400 group-hover:border-indigo-200"
                            placeholder={isSignUp ? "Create a secure password" : "Enter your password"}
                            required
                          />
                          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-500/5 to-purple-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                        </div>
                      </div>

                      {isSignUp && (
                        <div className="group">
                          <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                            <span className="text-green-500">🔒</span>
                            Confirm Password
                          </label>
                          <div className="relative">
                            <input
                              type="password"
                              id="confirmPassword"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              className="w-full p-4 border-2 border-gray-200 rounded-2xl text-gray-800 bg-gray-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-300 transition-all duration-300 placeholder-gray-400 group-hover:border-indigo-200"
                              placeholder="Confirm your password"
                              required
                            />
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-500/5 to-purple-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="group relative w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white p-4 rounded-2xl font-semibold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 via-purple-700 to-pink-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <span className="relative flex items-center justify-center gap-3">
                          <span className="text-xl">
                            {isSignUp ? '🚀' : '✨'}
                          </span>
                          {isSignUp ? 'Create My Account' : 'Sign Me In'}
                        </span>
                      </button>

                      {/* Toggle between login/signup */}
                      <div className="text-center pt-4 border-t border-gray-100">
                        <p className="text-gray-600 mb-3">
                          {isSignUp ? 'Already have an account?' : "Don't have an account yet?"}
                        </p>
                        <button 
                          type="button"
                          onClick={toggleSignUp} 
                          className="group inline-flex items-center gap-2 px-6 py-3 text-indigo-600 hover:text-white bg-indigo-50 hover:bg-indigo-600 font-semibold rounded-2xl transition-all duration-300 transform hover:scale-105 border-2 border-indigo-200 hover:border-indigo-600"
                        >
                          <span className="text-lg group-hover:rotate-12 transition-transform duration-300">
                            {isSignUp ? '👋' : '🌟'}
                          </span>
                          {isSignUp ? 'Sign In Instead' : 'Create Account'}
                        </button>
                      </div>
                    </form>
                  </div>

                    {/* Subtle shine effect */}
                    <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-0 animate-shine-delayed pointer-events-none"></div>
                  </div>
                </div>
              </div>
            ) : (
              !showWelcome && (
                <div className="bg-white rounded-lg shadow-lg p-8">
                {showFlashcards ? (
                  <div className="space-y-8">
                    {/* Clean Header */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                        <div className="flex items-center gap-4">
                          {/* Back button */}
                          <button
                            onClick={() => {
                              setShowFlashcards(false);
                              setStep(3); // Go back to difficulty selection
                              setFlippedCards(new Set());
                              setMasteredCards(new Set());
                              setStudyProgress({ correct: 0, total: 0 });
                              setFlashcards([]);
                            }}
                            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-indigo-600 bg-gray-50 hover:bg-indigo-50 rounded-xl transition-all duration-300 border border-gray-200 hover:border-indigo-200"
                          >
                            <span className="text-lg">←</span>
                            <span className="hidden sm:inline">Back</span>
                          </button>
                          <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-1">
                              {language} Flashcards
                            </h2>
                            <p className="text-gray-600">
                              {difficulty} level • {topic}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <button
                            onClick={() => setStudyMode(studyMode === 'grid' ? 'single' : 'grid')}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl transition-colors duration-300 border border-gray-200"
                          >
                            {studyMode === 'grid' ? (
                              <>
                                <span className="text-sm">📱</span>
                                <span className="hidden sm:inline">Focus Mode</span>
                              </>
                            ) : (
                              <>
                                <span className="text-sm">📋</span>
                                <span className="hidden sm:inline">Grid View</span>
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => {
                              const shuffled = [...flashcards].sort(() => Math.random() - 0.5);
                              setFlashcards(shuffled);
                              setFlippedCards(new Set());
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl transition-colors duration-300 border border-purple-200"
                          >
                            <span className="text-sm">🔀</span>
                            <span className="hidden sm:inline">Shuffle</span>
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Progress Bar - only show if there's progress */}
                    {studyProgress.total > 0 && (
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-5">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-green-800 font-medium">Study Progress</span>
                          <span className="text-green-700 text-sm font-medium">
                            {studyProgress.correct}/{studyProgress.total} correct ({Math.round((studyProgress.correct / studyProgress.total) * 100)}%)
                          </span>
                        </div>
                        <div className="w-full bg-green-200 rounded-full h-3 overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-green-500 to-emerald-500 h-3 rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${(studyProgress.correct / studyProgress.total) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    )}
                    
                    {isGenerating ? (
                      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <div className="flex flex-col items-center justify-center py-16 px-8">
                          <div className="relative mb-6">
                            <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-100"></div>
                            <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-500 border-t-transparent absolute top-0"></div>
                          </div>
                          <h3 className="text-xl font-semibold text-gray-800 mb-2">
                            Creating Your Flashcards
                          </h3>
                          <p className="text-gray-600 text-center max-w-md">
                            Our AI is generating personalized {difficulty.toLowerCase()} level {language} flashcards about {topic.toLowerCase()}...
                          </p>
                        </div>
                      </div>
                    ) : studyMode === 'single' ? (
                      // Single Card Study Mode - Beautiful Design
                      <div className="max-w-lg mx-auto space-y-8">
                        {/* Progress indicator with beautiful styling */}
                        <div className="text-center">
                          <div className="inline-block bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-800 px-6 py-3 rounded-full text-sm font-medium shadow-lg border border-indigo-200">
                            <span className="mr-2">📚</span>
                            Card {currentCardIndex + 1} of {shuffledCards.length}
                          </div>
                        </div>
                        
                        {shuffledCards.length > 0 && (
                          <div className="relative">
                            {/* Main flashcard with enhanced styling */}
                            <div className={`relative bg-gradient-to-br from-white via-gray-50 to-white rounded-3xl p-10 shadow-2xl min-h-[320px] flex flex-col justify-center transition-all duration-500 ${
                              isFlipping ? 'animate-flip' : 'hover:shadow-3xl hover:-translate-y-1'
                            } border-2 border-gray-100 hover:border-indigo-200`}>
                              
                              {/* Decorative background elements */}
                              <div className="absolute top-6 right-6 w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full opacity-30"></div>
                              <div className="absolute bottom-6 left-6 w-12 h-12 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full opacity-30"></div>
                              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full opacity-20"></div>
                              
                              <div className="text-center relative z-10">
                                <div className="text-2xl text-gray-800 mb-6 font-medium leading-relaxed px-4">
                                  {flippedCards.has(currentCardIndex) 
                                    ? shuffledCards[currentCardIndex].back 
                                    : shuffledCards[currentCardIndex].front}
                                </div>
                                
                                {/* Pronunciation buttons */}
                                <div className="flex gap-4 justify-center mb-8">
                                  {/* Front side pronunciation */}
                                  <button
                                    onClick={() => speakText(
                                      shuffledCards[currentCardIndex].front,
                                      'English',
                                      `front-${currentCardIndex}`
                                    )}
                                    disabled={isSpeaking === `front-${currentCardIndex}`}
                                    className="group flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl transition-all duration-300 border border-blue-200 hover:border-blue-300 shadow-sm hover:shadow-md disabled:opacity-70"
                                  >
                                    {isSpeaking === `front-${currentCardIndex}` ? (
                                      <>
                                        <span className="animate-pulse text-lg">🔊</span>
                                        <span className="text-sm">Speaking...</span>
                                      </>
                                    ) : (
                                      <>
                                        <span className="text-lg group-hover:scale-110 transition-transform duration-300">🔊</span>
                                        <span className="text-sm">English</span>
                                      </>
                                    )}
                                  </button>
                                  
                                  {/* Back side pronunciation */}
                                  <button
                                    onClick={() => speakText(
                                      shuffledCards[currentCardIndex].back,
                                      language,
                                      `back-${currentCardIndex}`
                                    )}
                                    disabled={isSpeaking === `back-${currentCardIndex}`}
                                    className="group flex items-center gap-2 px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl transition-all duration-300 border border-purple-200 hover:border-purple-300 shadow-sm hover:shadow-md disabled:opacity-70"
                                  >
                                    {isSpeaking === `back-${currentCardIndex}` ? (
                                      <>
                                        <span className="animate-pulse text-lg">🔊</span>
                                        <span className="text-sm">Speaking...</span>
                                      </>
                                    ) : (
                                      <>
                                        <span className="text-lg group-hover:scale-110 transition-transform duration-300">🔊</span>
                                        <span className="text-sm">{language}</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <button
                                  onClick={handleCardFlip}
                                  disabled={isFlipping}
                                  className="group relative px-10 py-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 text-white rounded-2xl hover:from-indigo-600 hover:via-purple-600 hover:to-indigo-700 transition-all duration-300 font-medium shadow-xl hover:shadow-2xl transform hover:-translate-y-1 disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden"
                                >
                                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                                  <span className="relative flex items-center gap-3">
                                    {isFlipping ? (
                                      <>
                                        <span className="animate-spin text-lg">🔄</span>
                                        Flipping...
                                      </>
                                    ) : flippedCards.has(currentCardIndex) ? (
                                      <>
                                        <span className="text-lg">�️</span>
                                        Show Front
                                      </>
                                    ) : (
                                      <>
                                        <span className="text-lg">✨</span>
                                        Reveal Answer
                                      </>
                                    )}
                                  </span>
                                </button>
                              </div>
                              
                              {/* Subtle shine effect */}
                              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                            </div>

                            {/* Keyboard shortcuts - elegant design */}
                            <div className="absolute -bottom-4 right-6 bg-gray-900 text-white px-4 py-2 rounded-xl text-xs opacity-70 hover:opacity-100 transition-all duration-300 shadow-lg">
                              <span className="mr-2">⌨️</span>
                              Press <kbd className="bg-gray-700 px-2 py-1 rounded text-xs mx-1">Space</kbd> to flip
                            </div>
                          </div>
                        )}
                        
                        {/* Self-assessment buttons - enhanced design */}
                        {flippedCards.has(currentCardIndex) && (
                          <div className="flex gap-6 justify-center">
                            <button
                              onClick={() => {
                                setStudyProgress(prev => ({ ...prev, total: prev.total + 1 }));
                                if (currentCardIndex < shuffledCards.length - 1) {
                                  setCurrentCardIndex(currentCardIndex + 1);
                                  setFlippedCards(new Set());
                                }
                              }}
                              className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-orange-50 to-red-50 border-2 border-orange-200 text-orange-700 rounded-2xl hover:from-orange-100 hover:to-red-100 hover:border-orange-300 transition-all duration-300 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                            >
                              <span className="text-2xl group-hover:scale-110 transition-transform duration-300">🤔</span>
                              <span>Need Practice</span>
                            </button>
                            <button
                              onClick={() => {
                                setStudyProgress(prev => ({ 
                                  correct: prev.correct + 1, 
                                  total: prev.total + 1 
                                }));
                                setMasteredCards(prev => new Set([...prev, shuffledCards[currentCardIndex].originalIndex]));
                                
                                // Track achievement progress
                                trackCardCompletion();
                                
                                if (currentCardIndex < shuffledCards.length - 1) {
                                  setCurrentCardIndex(currentCardIndex + 1);
                                  setFlippedCards(new Set());
                                }
                              }}
                              className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 text-green-700 rounded-2xl hover:from-green-100 hover:to-emerald-100 hover:border-green-300 transition-all duration-300 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                            >
                              <span className="text-2xl group-hover:scale-110 transition-transform duration-300">✅</span>
                              <span>Got It!</span>
                            </button>
                          </div>
                        )}
                        
                        {/* Enhanced navigation */}
                        <div className="flex justify-between items-center bg-white rounded-2xl p-6 shadow-lg border border-gray-100">
                          <button
                            onClick={() => {
                              if (currentCardIndex > 0) {
                                setCurrentCardIndex(currentCardIndex - 1);
                                setFlippedCards(new Set());
                              }
                            }}
                            disabled={currentCardIndex === 0}
                            className="flex items-center gap-2 px-6 py-3 text-indigo-600 hover:text-indigo-800 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-300 rounded-xl hover:bg-indigo-50 font-medium"
                          >
                            <span className="text-lg">←</span> Previous
                          </button>
                          
                          {/* Beautiful progress dots */}
                          <div className="flex gap-2">
                            {shuffledCards.slice(0, 8).map((_, i) => (
                              <div
                                key={i}
                                className={`w-3 h-3 rounded-full transition-all duration-300 ${
                                  i === currentCardIndex 
                                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 scale-125 shadow-lg' 
                                    : masteredCards.has(shuffledCards[i]?.originalIndex) 
                                      ? 'bg-gradient-to-r from-green-400 to-emerald-400 shadow-md' 
                                      : 'bg-gray-200 hover:bg-gray-300'
                                }`}
                              />
                            ))}
                            {shuffledCards.length > 8 && (
                              <span className="text-gray-400 text-sm ml-2 self-center">+{shuffledCards.length - 8}</span>
                            )}
                          </div>
                          
                          <button
                            onClick={() => {
                              if (currentCardIndex < shuffledCards.length - 1) {
                                setCurrentCardIndex(currentCardIndex + 1);
                                setFlippedCards(new Set());
                              }
                            }}
                            disabled={currentCardIndex === shuffledCards.length - 1}
                            className="flex items-center gap-2 px-6 py-3 text-indigo-600 hover:text-indigo-800 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-300 rounded-xl hover:bg-indigo-50 font-medium"
                          >
                            Next <span className="text-lg">→</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      // Grid View - Beautiful Card Design
                      <div className="grid gap-8">
                        {flashcards.map((card, index) => (
                          <div
                            key={index}
                            className={`group relative bg-gradient-to-br from-white to-gray-50 rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 shine-effect animate-scale-in ${
                              flippedCards.has(index) 
                                ? 'from-indigo-50 to-purple-50 border-2 border-indigo-200 shadow-indigo-100' 
                                : 'border-2 border-gray-100 hover:border-indigo-200'
                            } ${masteredCards.has(index) ? 'from-green-50 to-emerald-50 border-green-200 shadow-green-100 pulse-glow' : ''}`}
                            style={{ animationDelay: `${index * 100}ms` }}
                          >
                            {/* Card header with floating badges */}
                            <div className="flex justify-between items-start mb-6">
                              <div className="flex items-center gap-4">
                                <div className="relative">
                                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                                    {index + 1}
                                  </div>
                                  {masteredCards.has(index) && (
                                    <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                                      <span className="text-white text-xs">✓</span>
                                    </div>
                                  )}
                                </div>
                                {masteredCards.has(index) && (
                                  <div className="px-4 py-2 bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 rounded-full text-sm font-medium border border-green-200 shadow-sm">
                                    <span className="mr-1">🌟</span>
                                    Mastered
                                  </div>
                                )}
                              </div>
                              <button
                                onClick={() => handleGridCardFlip(index)}
                                disabled={flippingGridCard === index}
                                className="group/btn relative px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-2xl hover:from-indigo-600 hover:to-purple-700 transition-all duration-300 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-1 disabled:opacity-70 overflow-hidden"
                              >
                                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></div>
                                <span className="relative flex items-center gap-2">
                                  {flippingGridCard === index ? (
                                    <>
                                      <span className="animate-spin">🔄</span>
                                      Flipping
                                    </>
                                  ) : flippedCards.has(index) ? (
                                    <>
                                      <span>👁️</span>
                                      Show Front
                                    </>
                                  ) : (
                                    <>
                                      <span>✨</span>
                                      Reveal
                                    </>
                                  )}
                                </span>
                              </button>
                            </div>
                            
                            {/* Card content area with better styling */}
                            <div className={`relative bg-white rounded-2xl p-8 min-h-[120px] flex items-center justify-center border-2 border-gray-50 shadow-inner transition-all duration-300 ${
                              flippingGridCard === index ? 'animate-flip' : ''
                            } ${flippedCards.has(index) ? 'bg-gradient-to-br from-indigo-50 to-purple-50 border-indigo-100' : 'hover:bg-gray-50'}`}>
                              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-transparent via-white/50 to-transparent opacity-50"></div>
                              <div className="relative text-xl text-gray-800 text-center leading-relaxed font-medium">
                                {flippedCards.has(index) ? card.back : card.front}
                              </div>
                              
                              {/* Decorative corner elements */}
                              <div className="absolute top-4 right-4 w-2 h-2 bg-gradient-to-br from-indigo-200 to-purple-200 rounded-full opacity-60"></div>
                              <div className="absolute bottom-4 left-4 w-2 h-2 bg-gradient-to-br from-indigo-200 to-purple-200 rounded-full opacity-60"></div>
                            </div>
                            
                            {/* Pronunciation buttons for grid cards */}
                            <div className="flex gap-3 justify-center mt-4">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speakText(card.front, 'English', `grid-front-${index}`);
                                }}
                                disabled={isSpeaking === `grid-front-${index}`}
                                className="flex items-center gap-1 px-3 py-2 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-all duration-300 border border-blue-200 hover:border-blue-300 shadow-sm hover:shadow-md disabled:opacity-70"
                              >
                                {isSpeaking === `grid-front-${index}` ? (
                                  <span className="animate-pulse text-sm">🔊</span>
                                ) : (
                                  <span className="text-sm">🔊</span>
                                )}
                                <span>EN</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speakText(card.back, language, `grid-back-${index}`);
                                }}
                                disabled={isSpeaking === `grid-back-${index}`}
                                className="flex items-center gap-1 px-3 py-2 text-xs bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition-all duration-300 border border-purple-200 hover:border-purple-300 shadow-sm hover:shadow-md disabled:opacity-70"
                              >
                                {isSpeaking === `grid-back-${index}` ? (
                                  <span className="animate-pulse text-sm">🔊</span>
                                ) : (
                                  <span className="text-sm">🔊</span>
                                )}
                                <span>{language.slice(0, 2).toUpperCase()}</span>
                              </button>
                            </div>
                            
                            {/* Subtle floating effect */}
                            <div className="absolute inset-0 rounded-3xl bg-gradient-to-t from-indigo-600/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {/* Clean bottom navigation with options */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6 border-t border-gray-100">
                      <button
                        onClick={() => {
                          // Complete current session before resetting
                          completeStudySession();
                          
                          setShowFlashcards(false);
                          setStep(1); // Go all the way back to language selection
                          setFlippedCards(new Set());
                          setMasteredCards(new Set());
                          setStudyProgress({ correct: 0, total: 0 });
                          setFlashcards([]);
                          setLanguage('');
                          setTopic('');
                          setDifficulty('');
                        }}
                        className="inline-flex items-center gap-3 px-6 py-3 text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all duration-300 font-medium shadow-sm hover:shadow-md"
                      >
                        <span className="text-lg">🔄</span>
                        <span>Start Over</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          // Complete current session before changing topic
                          completeStudySession();
                          
                          setShowFlashcards(false);
                          setStep(2); // Go back to topic selection, keep language
                          setFlippedCards(new Set());
                          setMasteredCards(new Set());
                          setStudyProgress({ correct: 0, total: 0 });
                          setFlashcards([]);
                          setTopic('');
                          setDifficulty('');
                        }}
                        className="inline-flex items-center gap-3 px-6 py-3 text-purple-600 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 rounded-xl transition-all duration-300 font-medium shadow-sm hover:shadow-md"
                      >
                        <span className="text-lg">📝</span>
                        <span>Change Topic</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          // Complete current session before changing difficulty
                          completeStudySession();
                          
                          setShowFlashcards(false);
                          setStep(3); // Go back to difficulty selection, keep language & topic
                          setFlippedCards(new Set());
                          setMasteredCards(new Set());
                          setStudyProgress({ correct: 0, total: 0 });
                          setFlashcards([]);
                          setDifficulty('');
                        }}
                        className="inline-flex items-center gap-3 px-6 py-3 text-green-600 hover:text-green-800 bg-green-50 hover:bg-green-100 rounded-xl transition-all duration-300 font-medium shadow-sm hover:shadow-md"
                      >
                        <span className="text-lg">⚡</span>
                        <span>Change Level</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {step === 1 && (
                      <div className="space-y-8 relative">
                        {/* Decorative background elements */}
                        <div className="absolute -top-10 -left-10 w-32 h-32 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-2xl"></div>
                        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-gradient-to-tl from-pink-400/20 to-indigo-400/20 rounded-full blur-2xl"></div>
                        
                        <div className="relative z-10 text-center">
                          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-6 shadow-xl animate-bounce-slow">
                            <span className="text-3xl">🌍</span>
                          </div>
                          <h2 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">Choose Your Language</h2>
                          <p className="text-gray-600 text-lg mb-8">Begin your journey to fluency</p>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 relative z-10">
                          {[
                            { name: 'French', flag: '🇫🇷', color: 'from-blue-500 to-red-500' },
                            { name: 'Spanish', flag: '🇪🇸', color: 'from-red-500 to-yellow-500' },
                            { name: 'German', flag: '🇩🇪', color: 'from-gray-800 to-red-600' },
                            { name: 'Italian', flag: '🇮🇹', color: 'from-green-500 to-red-500' },
                            { name: 'Japanese', flag: '🇯🇵', color: 'from-red-600 to-white' },
                            { name: 'Chinese', flag: '🇨🇳', color: 'from-red-600 to-yellow-500' }
                          ].map((lang, index) => (
                            <button
                              key={lang.name}
                              onClick={() => {
                                setLanguage(lang.name);
                                setStep(2);
                              }}
                              className={`group relative py-8 px-6 rounded-2xl border-2 transition-all duration-500 transform hover:scale-105 hover:shadow-2xl animate-slide-up overflow-hidden ${
                                language === lang.name
                                  ? 'border-indigo-500 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-800 shadow-xl ring-4 ring-indigo-200'
                                  : 'border-gray-200 hover:border-indigo-400 text-gray-700 hover:bg-gradient-to-br hover:from-indigo-50 hover:to-purple-50 bg-white/80 backdrop-blur-sm hover:text-indigo-700'
                              }`}
                              style={{ animationDelay: `${index * 150}ms` }}
                            >
                              {/* Background gradient on hover */}
                              <div className={`absolute inset-0 bg-gradient-to-br ${lang.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
                              
                              <div className="relative z-10 flex flex-col items-center space-y-4">
                                <div className="text-4xl transform group-hover:scale-125 group-hover:rotate-12 transition-all duration-300">
                                  {lang.flag}
                                </div>
                                <span className="text-xl font-bold tracking-wide">{lang.name}</span>
                                
                                {/* Progress bar effect */}
                                <div className={`w-full h-1 rounded-full transition-all duration-500 ${
                                  language === lang.name 
                                    ? 'bg-gradient-to-r from-indigo-400 to-purple-400' 
                                    : 'bg-gray-200 group-hover:bg-gradient-to-r group-hover:from-indigo-300 group-hover:to-purple-300'
                                }`}></div>
                              </div>
                              
                              {/* Shine effect */}
                              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 group-hover:opacity-100 transform -skew-x-12 translate-x-full group-hover:translate-x-[-200%] transition-all duration-700"></div>
                              
                              {/* Selection indicator */}
                              {language === lang.name && (
                                <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                                  <span className="text-white text-xs">✓</span>
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {step === 2 && (
                      <div className="space-y-8 py-6 relative">
                        {/* Decorative background elements */}
                        <div className="absolute -top-8 -left-8 w-28 h-28 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 rounded-full blur-2xl"></div>
                        <div className="absolute -bottom-8 -right-8 w-36 h-36 bg-gradient-to-tl from-purple-400/20 to-pink-400/20 rounded-full blur-2xl"></div>
                        
                        <div className="relative z-10 text-center">
                          <div className="inline-flex items-center justify-center w-18 h-18 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full mb-6 shadow-xl animate-bounce-slow">
                            <span className="text-3xl">📚</span>
                          </div>
                          <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent mb-4">Select Your Topic</h2>
                          <p className="text-gray-600 text-lg mb-8">Choose what you&apos;d like to learn today</p>
                        </div>
                        
                        {/* Topic suggestions with icons */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 relative z-10">
                          {[
                            { name: 'Basic Greetings', icon: '👋', color: 'from-green-500 to-emerald-500' },
                            { name: 'Food & Cooking', icon: '🍳', color: 'from-orange-500 to-red-500' },
                            { name: 'Travel & Transport', icon: '✈️', color: 'from-blue-500 to-cyan-500' },
                            { name: 'Family & Friends', icon: '👨‍👩‍👧‍👦', color: 'from-pink-500 to-rose-500' },
                            { name: 'Restaurant Dining', icon: '🍽️', color: 'from-amber-500 to-orange-500' },
                            { name: 'Shopping', icon: '🛍️', color: 'from-purple-500 to-violet-500' },
                            { name: 'Work & Business', icon: '💼', color: 'from-gray-600 to-slate-600' },
                            { name: 'Hobbies & Sports', icon: '⚽', color: 'from-green-600 to-teal-600' },
                            { name: 'Weather & Seasons', icon: '🌤️', color: 'from-sky-500 to-blue-500' },
                            { name: 'Health & Body', icon: '🏥', color: 'from-red-500 to-pink-500' },
                            { name: 'House & Home', icon: '🏠', color: 'from-indigo-500 to-blue-500' },
                            { name: 'Emotions & Feelings', icon: '😊', color: 'from-yellow-500 to-orange-500' }
                          ].map((suggestion, index) => (
                            <button
                              key={suggestion.name}
                              onClick={() => setTopic(suggestion.name)}
                              className={`group relative p-4 rounded-xl border-2 transition-all duration-500 transform hover:scale-105 hover:shadow-xl animate-slide-up overflow-hidden ${
                                topic === suggestion.name
                                  ? 'border-indigo-500 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-800 shadow-lg ring-2 ring-indigo-200'
                                  : 'border-gray-200 hover:border-indigo-400 text-gray-700 hover:bg-gradient-to-br hover:from-indigo-50 hover:to-purple-50 bg-white/80 backdrop-blur-sm hover:text-indigo-700'
                              }`}
                              style={{ animationDelay: `${index * 50}ms` }}
                            >
                              {/* Background gradient on hover */}
                              <div className={`absolute inset-0 bg-gradient-to-br ${suggestion.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                              
                              <div className="relative z-10 flex flex-col items-center space-y-2">
                                <div className="text-2xl transform group-hover:scale-125 transition-all duration-300">
                                  {suggestion.icon}
                                </div>
                                <span className="text-sm font-semibold text-center leading-tight">{suggestion.name}</span>
                              </div>
                              
                              {/* Shine effect */}
                              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 group-hover:opacity-100 transform -skew-x-12 translate-x-full group-hover:translate-x-[-200%] transition-all duration-700"></div>
                              
                              {/* Selection indicator */}
                              {topic === suggestion.name && (
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                                  <span className="text-white text-xs">✓</span>
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                        
                        <button
                          onClick={() => setStep(3)}
                          disabled={!topic}
                          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 px-6 rounded-2xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-1 text-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none relative z-10"
                        >
                          Continue to Difficulty Selection
                        </button>
                      </div>
                    )}

                    {step === 3 && (
                      <div className="space-y-8 py-6 relative">
                        {/* Decorative background elements */}
                        <div className="absolute -top-5 -left-5 w-24 h-24 bg-gradient-to-br from-green-400/20 to-blue-400/20 rounded-full blur-xl"></div>
                        <div className="absolute -bottom-5 -right-5 w-32 h-32 bg-gradient-to-tl from-purple-400/20 to-pink-400/20 rounded-full blur-xl"></div>
                        
                        <div className="relative z-10 text-center">
                          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-4 shadow-lg animate-pulse">
                            <span className="text-2xl">🎯</span>
                          </div>
                          <h2 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-3">Choose Difficulty Level</h2>
                          <p className="text-gray-600 text-lg mb-8">Select the challenge that fits your skill level</p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
                          {[
                            { 
                              name: 'Beginner', 
                              icon: '🌱', 
                              description: 'New to the language',
                              color: 'from-green-500 to-emerald-500',
                              bgColor: 'from-green-50 to-emerald-50'
                            },
                            { 
                              name: 'Intermediate', 
                              icon: '🚀', 
                              description: 'Building confidence',
                              color: 'from-blue-500 to-indigo-500',
                              bgColor: 'from-blue-50 to-indigo-50'
                            },
                            { 
                              name: 'Advanced', 
                              icon: '🏆', 
                              description: 'Ready for challenges',
                              color: 'from-purple-500 to-pink-500',
                              bgColor: 'from-purple-50 to-pink-50'
                            }
                          ].map((level, index) => (
                            <button
                              key={level.name}
                              onClick={() => {
                                if (isGenerating) return;
                                setDifficulty(level.name);
                                handleSubmit(level.name);
                              }}
                              disabled={isGenerating}
                              className={`group relative py-8 px-6 rounded-2xl border-2 transition-all duration-500 transform hover:scale-105 hover:shadow-2xl animate-slide-up overflow-hidden ${
                                difficulty === level.name
                                  ? 'border-indigo-500 bg-gradient-to-br from-indigo-100 to-purple-100 text-indigo-800 shadow-xl ring-4 ring-indigo-200'
                                  : 'border-gray-200 hover:border-indigo-400 text-gray-700 hover:bg-gradient-to-br hover:from-indigo-50 hover:to-purple-50 bg-white/80 backdrop-blur-sm hover:text-indigo-700'
                              } ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
                              style={{ animationDelay: `${index * 150}ms` }}
                            >
                              {/* Background gradient on hover */}
                              <div className={`absolute inset-0 bg-gradient-to-br ${level.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
                              
                              <div className="relative z-10 flex flex-col items-center space-y-4">
                                <div className="text-4xl transform group-hover:scale-125 group-hover:rotate-12 transition-all duration-300">
                                  {level.icon}
                                </div>
                                
                                {isGenerating && difficulty === level.name ? (
                                  <div className="flex flex-col items-center space-y-2">
                                    <div className="flex items-center space-x-2">
                                      <span className="text-lg font-bold">Generating...</span>
                                      <svg className="animate-spin h-5 w-5 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                      </svg>
                                    </div>
                                    <div className="text-sm text-gray-500">Creating your flashcards...</div>
                                  </div>
                                ) : (
                                  <>
                                    <span className="text-xl font-bold tracking-wide">{level.name}</span>
                                    <span className="text-sm text-gray-500 text-center">{level.description}</span>
                                  </>
                                )}
                                
                                {/* Progress bar effect */}
                                <div className={`w-full h-1 rounded-full transition-all duration-500 ${
                                  difficulty === level.name 
                                    ? `bg-gradient-to-r ${level.color}` 
                                    : `bg-gray-200 group-hover:bg-gradient-to-r group-hover:${level.color}`
                                }`}></div>
                              </div>
                              
                              {/* Shine effect */}
                              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 group-hover:opacity-100 transform -skew-x-12 translate-x-full group-hover:translate-x-[-200%] transition-all duration-700"></div>
                              
                              {/* Selection indicator */}
                              {difficulty === level.name && !isGenerating && (
                                <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                                  <span className="text-white text-xs">✓</span>
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Navigation buttons */}
                    {step > 1 && (
                      <button
                        onClick={() => setStep(step - 1)}
                        className="mt-6 text-indigo-600 hover:text-purple-600 transition-colors duration-300 flex items-center gap-2"
                      >
                        ← Go Back
                      </button>
                    )}
                  </>
                )}
              </div>
              )
            )}
            
            {/* Profile Modal */}
            {showProfileModal && (
              <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
                <div className="bg-white rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-white/20 animate-scale-in">
                  <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
                      Your Profile
                    </h2>
                    <p className="text-gray-600">Track your progress and achievements</p>
                  </div>
                  
                  {/* Tabs */}
                  <div className="flex mb-6 bg-gray-100 rounded-xl p-1">
                    <button
                      onClick={() => setActiveProfileTab('profile')}
                      className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-300 ${
                        activeProfileTab === 'profile'
                          ? 'bg-white shadow-md text-indigo-600'
                          : 'text-gray-600 hover:text-indigo-600'
                      }`}
                    >
                      Profile Settings
                    </button>
                    <button
                      onClick={() => setActiveProfileTab('achievements')}
                      className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all duration-300 ${
                        activeProfileTab === 'achievements'
                          ? 'bg-white shadow-md text-indigo-600'
                          : 'text-gray-600 hover:text-indigo-600'
                      }`}
                    >
                      Achievements
                    </button>
                  </div>
                  
                  {activeProfileTab === 'profile' ? (
                    // Profile Settings Tab
                    <div>
                      {/* Avatar Selection */}
                      <div className="mb-6">
                        <label className="block text-sm font-semibold text-gray-800 mb-3">Choose Your Avatar</label>
                        <div className="grid grid-cols-6 gap-3">
                          {['👤', '🧑‍🎓', '👩‍🎓', '🧑‍💼', '👩‍💼', '🧑‍🏫', '👩‍🏫', '🧑‍💻', '👩‍💻', '🧑‍🎨', '👩‍🎨', '🧑‍🔬', '👩‍🔬', '🧑‍🍳', '👩‍🍳', '🧑‍⚕️', '👩‍⚕️', '🧑‍🚀'].map((avatar) => (
                            <button
                              key={avatar}
                              onClick={() => setUserProfile(prev => ({ ...prev, avatar }))}
                              className={`text-2xl p-3 rounded-xl border-2 transition-all duration-300 hover:scale-110 animate-bounce-slow ${
                                userProfile.avatar === avatar
                                  ? 'border-indigo-500 bg-indigo-50 shadow-lg ring-2 ring-indigo-200'
                                  : 'border-gray-200 hover:border-indigo-300 hover:bg-indigo-50'
                              }`}
                            >
                              {avatar}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      {/* Display Name */}
                      <div className="mb-6">
                        <label className="block text-sm font-semibold text-gray-800 mb-2">Display Name</label>
                        <input
                          type="text"
                          placeholder="How should we call you?"
                          value={userProfile.displayName}
                          onChange={(e) => setUserProfile(prev => ({ ...prev, displayName: e.target.value }))}
                          className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300 text-gray-900 placeholder-gray-500"
                        />
                      </div>
                      
                      {/* Learning Goal */}
                      <div className="mb-6">
                        <label className="block text-sm font-semibold text-gray-800 mb-2">Learning Goal</label>
                        <select
                          value={userProfile.learningGoal}
                          onChange={(e) => setUserProfile(prev => ({ ...prev, learningGoal: e.target.value }))}
                          className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300 text-gray-900 bg-white"
                        >
                          <option value="" className="text-gray-500">Select your goal...</option>
                          <option value="travel" className="text-gray-900">Travel & Tourism</option>
                          <option value="business" className="text-gray-900">Business & Career</option>
                          <option value="academic" className="text-gray-900">Academic Studies</option>
                          <option value="culture" className="text-gray-900">Cultural Interest</option>
                          <option value="family" className="text-gray-900">Family & Heritage</option>
                          <option value="hobby" className="text-gray-900">Personal Hobby</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    // Achievements Tab
                    <div>
                      {/* Stats Overview */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-200">
                          <div className="text-2xl font-bold text-blue-600">{userStats.currentStreak}</div>
                          <div className="text-sm text-gray-600">Current Streak</div>
                          <div className="text-xs text-blue-500">🔥 days</div>
                        </div>
                        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-xl border border-green-200">
                          <div className="text-2xl font-bold text-green-600">{userStats.cardsCompleted}</div>
                          <div className="text-sm text-gray-600">Cards Completed</div>
                          <div className="text-xs text-green-500">📚 total</div>
                        </div>
                        <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-200">
                          <div className="text-2xl font-bold text-purple-600">{userStats.achievementsUnlocked}</div>
                          <div className="text-sm text-gray-600">Achievements</div>
                          <div className="text-xs text-purple-500">🏆 unlocked</div>
                        </div>
                        <div className="bg-gradient-to-br from-orange-50 to-red-50 p-4 rounded-xl border border-orange-200">
                          <div className="text-2xl font-bold text-orange-600">{userStats.languagesStudied.size}</div>
                          <div className="text-sm text-gray-600">Languages</div>
                          <div className="text-xs text-orange-500">🌍 studied</div>
                        </div>
                      </div>
                      
                      {/* Achievement Categories */}
                      <div className="space-y-6">
                        {['Getting Started', 'Streaks', 'Progress', 'Languages', 'Excellence', 'Exploration', 'Challenge', 'Special'].map(category => {
                          const categoryAchievements = achievements.filter(a => a.category === category);
                          if (categoryAchievements.length === 0) return null;
                          
                          return (
                            <div key={category} className="border border-gray-200 rounded-xl p-4">
                              <h3 className="font-bold text-gray-800 mb-3 text-lg">{category}</h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {categoryAchievements.map(achievement => {
                                  const rarityColors = {
                                    bronze: 'from-orange-100 to-yellow-100 border-orange-200',
                                    silver: 'from-gray-100 to-slate-100 border-gray-300',
                                    gold: 'from-yellow-100 to-amber-100 border-yellow-300',
                                    platinum: 'from-cyan-100 to-blue-100 border-cyan-300',
                                    diamond: 'from-purple-100 to-pink-100 border-purple-300'
                                  };
                                  
                                  const progressPercent = (achievement.progress / achievement.maxProgress) * 100;
                                  
                                  return (
                                    <div
                                      key={achievement.id}
                                      className={`p-4 rounded-lg border-2 transition-all duration-300 ${
                                        achievement.unlocked
                                          ? `bg-gradient-to-br ${rarityColors[achievement.rarity]} shadow-md`
                                          : 'bg-gray-50 border-gray-200 opacity-70'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                          <span className="text-2xl">{achievement.icon}</span>
                                          <div>
                                            <h4 className={`font-semibold ${achievement.unlocked ? 'text-gray-800' : 'text-gray-500'}`}>
                                              {achievement.name}
                                            </h4>
                                            <p className={`text-sm ${achievement.unlocked ? 'text-gray-600' : 'text-gray-400'}`}>
                                              {achievement.description}
                                            </p>
                                          </div>
                                        </div>
                                        {achievement.unlocked && (
                                          <div className="text-xs bg-white/70 px-2 py-1 rounded-full text-gray-600">
                                            {achievement.rarity}
                                          </div>
                                        )}
                                      </div>
                                      
                                      {!achievement.unlocked && (
                                        <div className="mt-2">
                                          <div className="flex justify-between text-xs text-gray-500 mb-1">
                                            <span>Progress</span>
                                            <span>{achievement.progress}/{achievement.maxProgress}</span>
                                          </div>
                                          <div className="w-full bg-gray-200 rounded-full h-2">
                                            <div
                                              className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                                              style={{ width: `${progressPercent}%` }}
                                            ></div>
                                          </div>
                                        </div>
                                      )}
                                      
                                      {achievement.unlocked && achievement.unlockedAt && (
                                        <div className="text-xs text-gray-500 mt-2">
                                          Unlocked {achievement.unlockedAt.toLocaleDateString()}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  
                  {/* Action Buttons */}
                  <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
                    <button
                      onClick={() => setShowProfileModal(false)}
                      className="flex-1 px-4 py-3 text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-all duration-300 font-medium"
                    >
                      Close
                    </button>
                    {activeProfileTab === 'profile' && (
                      <button
                        onClick={() => {
                          localStorage.setItem('userProfile', JSON.stringify(userProfile));
                          setShowProfileModal(false);
                        }}
                        className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 font-medium shadow-lg hover:shadow-xl"
                      >
                        Save Profile
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* Challenge Modal */}
            {showChallengeModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                <div className="bg-white/20 backdrop-blur-lg rounded-3xl border border-white/30 p-8 max-w-4xl w-full max-h-[90vh] overflow-auto shadow-2xl">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                        <span className="text-2xl">🏆</span>
                      </div>
                      <div>
                        <h2 className="text-2xl font-bold text-white">{language} Challenge</h2>
                        <p className="text-white/80">
                          {difficulty} level • {topic}
                          {language.toLowerCase() === 'french' && topic ? 
                            ` • Specialized ${topic.toLowerCase()} expressions` : 
                            ' • Advanced phrases and expressions'
                          }
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowChallengeModal(false)}
                      className="text-white/60 hover:text-white transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {challengeCards.length > 0 && (
                    <div className="space-y-6">
                      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-white/80">Challenge Progress</span>
                          <span className="text-white font-semibold">
                            {challengeScore.correct} / {challengeCards.length}
                          </span>
                        </div>
                        <div className="w-full bg-white/20 rounded-full h-3">
                          <div 
                            className="bg-gradient-to-r from-green-400 to-emerald-500 h-3 rounded-full transition-all duration-500"
                            style={{ width: `${(challengeScore.correct / challengeCards.length) * 100}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="grid gap-4">
                        {challengeCards.map((card, index) => (
                          <div 
                            key={index}
                            className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20"
                          >
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <h3 className="text-lg font-semibold text-white">
                                  Challenge {index + 1}
                                </h3>
                                <div className="flex items-center space-x-2">
                                  <button
                                    onClick={() => speakText(card.front, language, `challenge-${index}`)}
                                    className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
                                  >
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M18 12a8 8 0 01-8 8m0-16a8 8 0 018 8" />
                                    </svg>
                                  </button>
                                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                                    card.challenge_type === 'idiom' ? 'bg-purple-500/20 text-purple-200' :
                                    card.challenge_type === 'technical' ? 'bg-blue-500/20 text-blue-200' :
                                    'bg-red-500/20 text-red-200'
                                  }`}>
                                    {card.challenge_type === 'idiom' ? 'Idiom' :
                                     card.challenge_type === 'technical' ? 'Technical' : 'Complex'}
                                  </span>
                                </div>
                              </div>

                              <div className="text-center">
                                <p className="text-2xl font-bold text-white mb-2">{card.front}</p>
                                <p className="text-white/60 text-sm mb-4">Select the best translation</p>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* For challenge cards, we'll create multiple choice options from the back */}
                                {(() => {
                                  // Create 4 options with the correct answer and 3 realistic distractors
                                  const correctAnswer = card.back;
                                  const options = [correctAnswer];
                                  
                                  // Generate realistic distractor options based on challenge type
                                  let distractors: string[] = [];
                                  
                                  if (card.challenge_type === 'idiom') {
                                    // Idiom distractors - literal translations or similar idioms
                                    if (card.front.includes('break the ice')) {
                                      if (language.toLowerCase() === 'spanish') {
                                        distractors = ['quebrar hielo', 'romper nieve', 'destrozar cristal'];
                                      } else if (language.toLowerCase() === 'french') {
                                        distractors = ['casser glace', 'briser neige', 'détruire cristal'];
                                      } else if (language.toLowerCase() === 'german') {
                                        distractors = ['Eis zerbrechen', 'Schnee brechen', 'Glas zerstören'];
                                      } else {
                                        distractors = ['literal translation', 'break ice literally', 'destroy ice'];
                                      }
                                    } else if (card.front.includes('raining cats and dogs')) {
                                      if (language.toLowerCase() === 'spanish') {
                                        distractors = ['llueven gatos y perros', 'lluvia de animales', 'tormenta animal'];
                                      } else if (language.toLowerCase() === 'french') {
                                        distractors = ['il pleut des chats et des chiens', 'pluie d\'animaux', 'tempête animale'];
                                      } else if (language.toLowerCase() === 'german') {
                                        distractors = ['es regnet Katzen und Hunde', 'Tierregen', 'Tiersturm'];
                                      } else {
                                        distractors = ['literal rain animals', 'animal storm', 'pet precipitation'];
                                      }
                                    } else if (card.front.includes('hit the nail')) {
                                      if (language.toLowerCase() === 'spanish') {
                                        distractors = ['golpear el clavo', 'martillar correctamente', 'clavar perfecto'];
                                      } else if (language.toLowerCase() === 'french') {
                                        distractors = ['frapper le clou', 'marteler correctement', 'clouer parfait'];
                                      } else if (language.toLowerCase() === 'german') {
                                        distractors = ['den Nagel schlagen', 'richtig hämmern', 'perfekt nageln'];
                                      } else {
                                        distractors = ['hit nail literally', 'hammer correctly', 'nail perfectly'];
                                      }
                                    } else {
                                      distractors = ['literal translation', 'direct meaning', 'word-for-word'];
                                    }
                                  } else if (card.challenge_type === 'professional') {
                                    // Professional term distractors
                                    if (language.toLowerCase() === 'spanish') {
                                      distractors = ['trabajo en equipo', 'cooperación', 'participación'];
                                    } else if (language.toLowerCase() === 'french') {
                                      distractors = ['travail d\'équipe', 'coopération', 'participation'];
                                    } else if (language.toLowerCase() === 'german') {
                                      distractors = ['Teamwork', 'Kooperation', 'Teilnahme'];
                                    } else {
                                      distractors = ['teamwork', 'cooperation', 'participation'];
                                    }
                                  } else {
                                    // Complex word distractors - similar but incorrect meanings
                                    if (language.toLowerCase() === 'spanish') {
                                      distractors = ['sin embargo', 'por tanto', 'además'];
                                    } else if (language.toLowerCase() === 'french') {
                                      distractors = ['cependant', 'donc', 'aussi'];
                                    } else if (language.toLowerCase() === 'german') {
                                      distractors = ['jedoch', 'daher', 'außerdem'];
                                    } else {
                                      distractors = ['however', 'therefore', 'also'];
                                    }
                                  }
                                  
                                  // Add distractors to options
                                  distractors.forEach(distractor => {
                                    if (options.length < 4 && distractor !== correctAnswer) {
                                      options.push(distractor);
                                    }
                                  });
                                  
                                  // If we don't have enough options, add some generic ones
                                  while (options.length < 4) {
                                    const genericOptions = ['opción incorrecta', 'respuesta falsa', 'traducción errónea'];
                                    const generic = genericOptions[options.length - 1];
                                    if (!options.includes(generic)) {
                                      options.push(generic);
                                    } else {
                                      break;
                                    }
                                  }
                                  
                                  // Shuffle options
                                  for (let i = options.length - 1; i > 0; i--) {
                                    const j = Math.floor(Math.random() * (i + 1));
                                    [options[i], options[j]] = [options[j], options[i]];
                                  }
                                  
                                  return options.map((option, optionIndex) => (
                                    <button
                                      key={optionIndex}
                                      onClick={() => {
                                        const newAnswers = [...challengeAnswers];
                                        newAnswers[index] = option;
                                        setChallengeAnswers(newAnswers);
                                        
                                        // Check if correct
                                        if (option === correctAnswer) {
                                          setChallengeScore(prev => ({
                                            ...prev,
                                            correct: prev.correct + (challengeAnswers[index] !== correctAnswer ? 1 : 0)
                                          }));
                                        } else {
                                          setChallengeScore(prev => ({
                                            ...prev,
                                            correct: prev.correct - (challengeAnswers[index] === correctAnswer ? 1 : 0)
                                          }));
                                        }
                                      }}
                                      className={`p-4 rounded-xl border transition-all duration-200 text-left ${
                                        challengeAnswers[index] === option
                                          ? option === correctAnswer
                                            ? 'bg-green-500/20 border-green-400 text-green-200'
                                            : 'bg-red-500/20 border-red-400 text-red-200'
                                          : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                                      }`}
                                    >
                                      {option}
                                    </button>
                                  ));
                                })()}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-center space-x-4 pt-4">
                        <button
                          onClick={() => {
                            setChallengeCards([]);
                            setChallengeAnswers([]);
                            setChallengeScore({ correct: 0, total: 0 });
                            setShowChallengeModal(false);
                          }}
                          className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl border border-white/20 text-white transition-colors"
                        >
                          Close Challenge
                        </button>
                        <button
                          onClick={async () => {
                            const correctAnswers = challengeScore.correct;
                            const totalQuestions = challengeCards.length;
                            const percentage = (correctAnswers / totalQuestions) * 100;
                            
                            // Award achievement for high performance
                            if (percentage >= 80) {
                              const newAchievement = 'challenge_master';
                              const unlockedAchievementIds = achievements.filter(a => a.unlocked).map(a => a.id);
                              if (!unlockedAchievementIds.includes(newAchievement)) {
                                const updatedAchievements = achievements.map(a => 
                                  a.id === newAchievement ? { ...a, unlocked: true } : a
                                );
                                setAchievements(updatedAchievements);
                                setNewlyUnlockedAchievements([newAchievement]);
                                
                                setTimeout(() => setNewlyUnlockedAchievements([]), 3000);
                              }
                            }
                            
                            // Generate new challenge
                            await generateChallengeCards();
                          }}
                          className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-xl text-white transition-colors"
                        >
                          New Challenge
                        </button>
                      </div>

                      {challengeScore.correct === challengeCards.length && challengeCards.length > 0 && (
                        <div className="bg-gradient-to-r from-green-400/20 to-emerald-500/20 backdrop-blur-sm rounded-2xl p-6 border border-green-400/30 text-center">
                          <div className="text-4xl mb-2">🎉</div>
                          <h3 className="text-xl font-bold text-green-200 mb-2">Perfect Score!</h3>
                          <p className="text-green-100/80">You&apos;ve mastered this challenge! Ready for another?</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}            {/* Achievement Notifications */}
            {newlyUnlockedAchievements.length > 0 && (
              <div className="fixed top-4 right-4 z-50 space-y-2">
                {newlyUnlockedAchievements.map(achievementId => {
                  const achievement = achievements.find(a => a.id === achievementId);
                  if (!achievement) return null;
                  
                  const rarityColors = {
                    bronze: 'from-orange-400 to-yellow-400',
                    silver: 'from-gray-400 to-slate-400',
                    gold: 'from-yellow-400 to-amber-400',
                    platinum: 'from-cyan-400 to-blue-400',
                    diamond: 'from-purple-400 to-pink-400'
                  };
                  
                  return (
                    <div
                      key={achievementId}
                      className="bg-white rounded-2xl p-4 shadow-2xl border-2 border-transparent bg-gradient-to-r from-white to-white animate-slide-in-right max-w-sm"
                      style={{
                        backgroundImage: `linear-gradient(white, white), linear-gradient(135deg, ${rarityColors[achievement.rarity].split(' ')[1]}, ${rarityColors[achievement.rarity].split(' ')[3]})`,
                        backgroundClip: 'padding-box, border-box',
                        backgroundOrigin: 'border-box'
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-3xl animate-bounce">{achievement.icon}</div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-gray-800">Achievement Unlocked!</h3>
                            <span className={`text-xs px-2 py-1 rounded-full text-white bg-gradient-to-r ${rarityColors[achievement.rarity]}`}>
                              {achievement.rarity.toUpperCase()}
                            </span>
                          </div>
                          <p className="font-semibold text-indigo-600">{achievement.name}</p>
                          <p className="text-sm text-gray-600">{achievement.description}</p>
                        </div>
                        <button
                          onClick={() => setNewlyUnlockedAchievements(prev => prev.filter(id => id !== achievementId))}
                          className="text-gray-400 hover:text-gray-600 text-xl"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}