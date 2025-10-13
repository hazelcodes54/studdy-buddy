'use client';
import { useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motivationalQuotes } from './constants/motivationalQuotes';
import type { Flashcard, ShuffledFlashcard } from './types/user';
import './animations.css';

// Dynamically import heavy components to reduce initial bundle size
const LoginPage = dynamic(() => import('./components/LoginPage'), {
  loading: () => <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-500 border-t-transparent mx-auto mb-4"></div>
      <p className="text-indigo-600 font-medium">Loading...</p>
    </div>
  </div>
});

export default function Home() {
  const [showLoginPage, setShowLoginPage] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [step, setStep] = useState(1);
  const [language, setLanguage] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
  const [shuffledCards, setShuffledCards] = useState<ShuffledFlashcard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [studyMode, setStudyMode] = useState<'grid' | 'single'>('grid');
  const [masteredCards, setMasteredCards] = useState<Set<number>>(new Set());
  const [studyProgress, setStudyProgress] = useState({ correct: 0, total: 0 });
  const [isFlipping, setIsFlipping] = useState(false);
  const [flippingGridCard, setFlippingGridCard] = useState<number | null>(null);
  const [lastRequestTime, setLastRequestTime] = useState(0);
  
  // Text-to-speech functionality
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null);

  // Memoize the selected quote to prevent unnecessary re-renders
  const selectedQuote = useMemo(() => {
    return motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
  }, []);

  // Handle login from LoginPage component
  const handleLogin = useCallback((loggedIn: boolean, userName?: string) => {
    setIsLoggedIn(loggedIn);
    if (loggedIn && userName) {
      setName(userName);
      setShowWelcome(true);
      setTimeout(() => {
        setShowWelcome(false);
      }, 5000);
    }
  }, []);

  const handleLogout = useCallback(() => {
    setIsLoggedIn(false);
    setShowLoginPage(false);
    setStep(1);
    setLanguage('');
    setTopic('');
    setDifficulty('');
    setName('');
    setError('');
  }, []);

  // Text-to-speech function
  const speakText = useCallback((text: string, language: string, cardId: string): void => {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }

    setIsSpeaking(cardId);

    const utterance = new SpeechSynthesisUtterance(text);
    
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
    utterance.rate = 0.8;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onend = () => setIsSpeaking(null);
    utterance.onerror = () => setIsSpeaking(null);

    window.speechSynthesis.speak(utterance);
  }, []);

  // Handle card flip with animation (single card mode)
  const handleCardFlip = useCallback(() => {
    if (isFlipping) return;
    
    setIsFlipping(true);
    
    setTimeout(() => {
      const newFlipped = new Set(flippedCards);
      if (newFlipped.has(currentCardIndex)) {
        newFlipped.delete(currentCardIndex);
      } else {
        newFlipped.add(currentCardIndex);
      }
      setFlippedCards(newFlipped);
    }, 150);
    
    setTimeout(() => {
      setIsFlipping(false);
    }, 300);
  }, [isFlipping, flippedCards, currentCardIndex]);

  // Handle grid card flip with animation
  const handleGridCardFlip = useCallback((index: number) => {
    if (flippingGridCard === index) return;
    
    setFlippingGridCard(index);
    
    setTimeout(() => {
      const newFlipped = new Set(flippedCards);
      if (newFlipped.has(index)) {
        newFlipped.delete(index);
      } else {
        newFlipped.add(index);
      }
      setFlippedCards(newFlipped);
    }, 150);
    
    setTimeout(() => {
      setFlippingGridCard(null);
    }, 300);
  }, [flippingGridCard, flippedCards]);

  const handleSubmit = useCallback(async (difficultyOverride?: string) => {
    const currentDifficulty = difficultyOverride || difficulty;
    
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < 3000) {
      setError('Please wait a moment before generating new flashcards.');
      return;
    }

    setIsGenerating(true);
    setError('');
    setShowFlashcards(false);
    setLastRequestTime(now);
    
    try {
      if (!language || !topic || !currentDifficulty) {
        setError('Please select a language, topic, and difficulty level');
        setIsGenerating(false);
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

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
      
      const shuffled = data.flashcards.map((card: Flashcard, index: number) => ({
        ...card,
        originalIndex: index
      })).sort(() => Math.random() - 0.5);
      setShuffledCards(shuffled);
      setCurrentCardIndex(0);
      setMasteredCards(new Set());
      setStudyProgress({ correct: 0, total: 0 });
      
      if (data.notice) {
        setError(data.notice);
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
  }, [difficulty, language, topic, lastRequestTime]);

  if (!isLoggedIn) {
    return <LoginPage onLogin={handleLogin} />;
  }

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
            <div className="absolute top-0 right-0 z-50 flex gap-3">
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

            {showWelcome && (
              <div className="fixed inset-0 bg-gradient-to-br from-indigo-900/20 via-purple-900/20 to-pink-900/20 backdrop-blur-md flex items-center justify-center z-50 animate-fade-in">
                <div className="relative bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/30 p-12 max-w-3xl mx-4 transform scale-110 animate-scale-in">
                  <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-6 shadow-xl animate-bounce-slow">
                      <span className="text-4xl">🎉</span>
                    </div>
                    <h2 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-2 animate-welcome">
                      Welcome Back!
                    </h2>
                    <p className="text-lg text-gray-600 font-medium">
                      Hello, {name} ✨
                    </p>
                  </div>
                  
                  <div className="relative bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 rounded-2xl p-8 border border-indigo-100 shadow-inner animate-slide-up">
                    <div className="absolute -top-4 left-6 w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
                      <span className="text-white text-lg">&ldquo;</span>
                    </div>
                    
                    <div className="pt-4">
                      <blockquote className="text-2xl text-gray-800 font-medium leading-relaxed text-center italic mb-6">
                        &ldquo;{selectedQuote.quote}&rdquo;
                      </blockquote>
                      
                      <div className="text-right">
                        <cite className="text-lg text-indigo-600 font-semibold not-italic">
                          — {selectedQuote.author}
                        </cite>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg shadow-lg p-8">
              {showFlashcards ? (
                <div className="space-y-8">
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => {
                            setShowFlashcards(false);
                            setFlippedCards(new Set());
                            setMasteredCards(new Set());
                            setStudyProgress({ correct: 0, total: 0 });
                            setFlashcards([]);
                          }}
                          className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-indigo-600 bg-gray-50 hover:bg-indigo-50 rounded-xl transition-all duration-300 border border-gray-200 hover:border-indigo-200"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
                          </svg>
                          Back
                        </button>
                        <div>
                          <h3 className="text-xl font-bold text-gray-800">{language} • {topic}</h3>
                          <p className="text-sm text-gray-600">{difficulty} Level • {flashcards.length} cards</p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setStudyMode(studyMode === 'grid' ? 'single' : 'grid')}
                          className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl transition-colors duration-300 border border-gray-200"
                        >
                          {studyMode === 'grid' ? '📱 Single' : '📋 Grid'}
                        </button>
                      </div>
                    </div>
                  </div>
                  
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
                    // Single Card Study Mode
                    <div className="max-w-lg mx-auto space-y-8">
                      <div className="text-center">
                        <div className="inline-block bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-800 px-6 py-3 rounded-full text-sm font-medium shadow-lg border border-indigo-200">
                          <span className="mr-2">📚</span>
                          Card {currentCardIndex + 1} of {shuffledCards.length}
                        </div>
                      </div>
                      
                      {shuffledCards.length > 0 && (
                        <div className="relative">
                          <div className={`relative bg-gradient-to-br from-white via-gray-50 to-white rounded-3xl p-10 shadow-2xl min-h-[320px] flex flex-col justify-center transition-all duration-500 ${
                            isFlipping ? 'animate-flip' : 'hover:shadow-3xl hover:-translate-y-1'
                          } border-2 border-gray-100 hover:border-indigo-200`}>
                            
                            <div className="text-center relative z-10">
                              <div className="text-3xl font-bold text-gray-800 mb-6 leading-relaxed">
                                {flippedCards.has(currentCardIndex) 
                                  ? shuffledCards[currentCardIndex]?.back 
                                  : shuffledCards[currentCardIndex]?.front}
                              </div>
                              
                              <button
                                onClick={handleCardFlip}
                                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                              >
                                <span className="text-lg">🔄</span>
                                <span>Flip Card</span>
                              </button>
                              
                              {flippedCards.has(currentCardIndex) && (
                                <div className="mt-6 flex gap-3 justify-center">
                                  <button
                                    onClick={() => speakText(
                                      shuffledCards[currentCardIndex]?.back || '', 
                                      language, 
                                      `back-${currentCardIndex}`
                                    )}
                                    disabled={isSpeaking === `back-${currentCardIndex}`}
                                    className="flex items-center gap-2 px-4 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg border border-green-200 hover:border-green-300 transition-all duration-300 disabled:opacity-50"
                                  >
                                    {isSpeaking === `back-${currentCardIndex}` ? '🔊' : '🔊'}
                                    <span className="text-sm">Listen</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                      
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
                            <span className="text-xl">🤔</span>
                            <span>Need Practice</span>
                          </button>
                          <button
                            onClick={() => {
                              setStudyProgress(prev => ({ 
                                correct: prev.correct + 1, 
                                total: prev.total + 1 
                              }));
                              setMasteredCards(prev => new Set([...prev, shuffledCards[currentCardIndex].originalIndex]));
                              
                              if (currentCardIndex < shuffledCards.length - 1) {
                                setCurrentCardIndex(currentCardIndex + 1);
                                setFlippedCards(new Set());
                              }
                            }}
                            className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 text-green-700 rounded-2xl hover:from-green-100 hover:to-emerald-100 hover:border-green-300 transition-all duration-300 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-1"
                          >
                            <span className="text-xl">✅</span>
                            <span>Got it!</span>
                          </button>
                        </div>
                      )}
                      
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
                          ← Previous
                        </button>
                        
                        <div className="flex gap-2">
                          {shuffledCards.map((_, index) => (
                            <div
                              key={index}
                              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                                index === currentCardIndex
                                  ? 'bg-indigo-600 scale-125'
                                  : masteredCards.has(shuffledCards[index]?.originalIndex)
                                  ? 'bg-green-400'
                                  : 'bg-gray-300'
                              }`}
                            />
                          ))}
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
                          Next →
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Grid View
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
                          <div className="flex justify-between items-start mb-6">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                              Card {index + 1}
                            </span>
                            {masteredCards.has(index) && (
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                ✅ Mastered
                              </span>
                            )}
                          </div>
                          
                          <div className={`relative bg-white rounded-2xl p-8 min-h-[120px] flex items-center justify-center border-2 border-gray-50 shadow-inner transition-all duration-300 ${
                            flippingGridCard === index ? 'animate-flip' : ''
                          } ${flippedCards.has(index) ? 'bg-gradient-to-br from-indigo-50 to-purple-50 border-indigo-100' : 'hover:bg-gray-50'}`}>
                            <div className="text-center w-full">
                              <div className="text-2xl font-bold text-gray-800 mb-4 leading-relaxed">
                                {flippedCards.has(index) ? card.back : card.front}
                              </div>
                              <button
                                onClick={() => handleGridCardFlip(index)}
                                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all duration-300"
                              >
                                <span>🔄</span>
                                <span>Flip</span>
                              </button>
                            </div>
                          </div>
                          
                          <div className="flex gap-3 justify-center mt-4">
                            <button
                              onClick={() => speakText(card.front, 'English', `front-${index}`)}
                              disabled={isSpeaking === `front-${index}`}
                              className="flex items-center gap-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg border border-blue-200 hover:border-blue-300 transition-all duration-300 text-sm disabled:opacity-50"
                            >
                              {isSpeaking === `front-${index}` ? '🔊' : '🔊'}
                              <span>EN</span>
                            </button>
                            <button
                              onClick={() => speakText(card.back, language, `back-${index}`)}
                              disabled={isSpeaking === `back-${index}`}
                              className="flex items-center gap-1 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg border border-green-200 hover:border-green-300 transition-all duration-300 text-sm disabled:opacity-50"
                            >
                              {isSpeaking === `back-${index}` ? '🔊' : '🔊'}
                              <span>{language.slice(0, 2).toUpperCase()}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6 border-t border-gray-100">
                    <button
                      onClick={() => {
                        setShowFlashcards(false);
                        setStep(1);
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
                        setShowFlashcards(false);
                        setStep(2);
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
                        setShowFlashcards(false);
                        setStep(3);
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
                      <div className="relative z-10 text-center">
                        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-6 shadow-xl animate-bounce-slow">
                          <span className="text-4xl">🌍</span>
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
                            key={index}
                            onClick={() => {
                              setLanguage(lang.name);
                              setStep(2);
                            }}
                            className={`group relative p-6 rounded-2xl bg-white shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 border-2 ${
                              language === lang.name ? 'border-indigo-500 shadow-indigo-200' : 'border-gray-200 hover:border-indigo-300'
                            } animate-scale-in`}
                            style={{ animationDelay: `${index * 100}ms` }}
                          >
                            <div className="flex flex-col items-center space-y-3">
                              <div className="text-4xl mb-2 group-hover:scale-110 transition-transform duration-300">
                                {lang.flag}
                              </div>
                              <h3 className="text-lg font-bold text-gray-800 group-hover:text-indigo-700 transition-colors duration-300">
                                {lang.name}
                              </h3>
                            </div>
                            <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${lang.color} opacity-0 group-hover:opacity-10 transition-all duration-300`}></div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-8 py-6 relative">
                      <div className="relative z-10 text-center">
                        <div className="inline-flex items-center justify-center w-18 h-18 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full mb-6 shadow-xl animate-bounce-slow">
                          <span className="text-4xl">📚</span>
                        </div>
                        <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent mb-4">Select Your Topic</h2>
                        <p className="text-gray-600 text-lg mb-8">Choose what you&apos;d like to learn today</p>
                      </div>
                      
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
                            key={index}
                            onClick={() => setTopic(suggestion.name)}
                            className={`group relative p-4 rounded-2xl bg-white shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border-2 ${
                              topic === suggestion.name ? 'border-indigo-500 shadow-indigo-200' : 'border-gray-200 hover:border-indigo-300'
                            } animate-fade-in`}
                            style={{ animationDelay: `${index * 50}ms` }}
                          >
                            <div className="flex flex-col items-center space-y-2">
                              <div className="text-2xl mb-1 group-hover:scale-110 transition-transform duration-300">
                                {suggestion.icon}
                              </div>
                              <h3 className="text-sm font-semibold text-gray-800 group-hover:text-indigo-700 transition-colors duration-300 text-center leading-tight">
                                {suggestion.name}
                              </h3>
                            </div>
                            <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${suggestion.color} opacity-0 group-hover:opacity-10 transition-all duration-300`}></div>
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
                      <div className="relative z-10 text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mb-4 shadow-lg animate-pulse">
                          <span className="text-3xl">⚡</span>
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
                            key={index}
                            onClick={() => {
                              setDifficulty(level.name);
                              handleSubmit(level.name);
                            }}
                            className={`group relative p-8 rounded-3xl bg-gradient-to-br ${level.bgColor} shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-3 border-2 ${
                              difficulty === level.name ? 'border-indigo-500 shadow-indigo-200' : 'border-gray-200 hover:border-indigo-300'
                            } animate-scale-in`}
                            style={{ animationDelay: `${index * 150}ms` }}
                          >
                            <div className="flex flex-col items-center space-y-4">
                              <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${level.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                                <span className="text-2xl">{level.icon}</span>
                              </div>
                              <div className="text-center">
                                <h3 className="text-xl font-bold text-gray-800 group-hover:text-indigo-700 transition-colors duration-300 mb-2">
                                  {level.name}
                                </h3>
                                <p className="text-gray-600 text-sm">
                                  {level.description}
                                </p>
                              </div>
                            </div>
                            <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${level.color} opacity-0 group-hover:opacity-5 transition-all duration-300`}></div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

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
          </main>
        </div>
      )}
    </div>
  );
}