'use client';
import { useState, useEffect } from 'react';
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

  const handleSubmit = async () => {
    setIsGenerating(true);
    setError(''); // Clear any previous errors
    setShowFlashcards(false); // Hide any previous flashcards
    
    try {
      // Here we'll make an API call to generate flashcards
      console.log('Starting flashcard generation...');
      console.log('Parameters:', { language, topic, difficulty });
      
      if (!language || !topic || !difficulty) {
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
        body: JSON.stringify({ language, topic, difficulty }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate flashcards');
      }

      setFlashcards(data.flashcards);
      setShowFlashcards(true);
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
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-16 animate-float">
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
                  className="group relative bg-pink-200/90 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 cursor-pointer animate-slide-up"
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  <div className="text-2xl font-bold text-blue-900 group-hover:scale-105 transition-transform duration-300">
                    {item.text}
                  </div>
                  <div className="absolute -top-3 -right-3 text-4xl transform rotate-12 group-hover:rotate-0 transition-transform duration-300">
                    {item.icon}
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>
      ) : (
        <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 p-8">
          <main className="max-w-4xl mx-auto relative">
            {isLoggedIn && (
              <div className="absolute top-0 right-0 z-50">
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
            )}

            <div className="text-center mb-12">
              <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-4 drop-shadow-sm">
                AI Language Flashcards
              </h1>
              <p className="text-xl text-indigo-600/80 font-medium">
                Let AI create personalized flashcards for your language learning journey
              </p>
            </div>

            {showWelcome && (
              <div className="fixed inset-0 bg-blue-50 bg-opacity-95 flex items-center justify-center z-50 animate-fade-in">
                <div className="text-center p-8 rounded-lg max-w-2xl">
                  <h2 className="text-3xl font-bold text-gray-800 mb-4 animate-welcome">
                    Welcome, {name || email}!
                  </h2>
                  <div className="mt-6 text-xl text-gray-700 italic animate-slide-up">
                    "{selectedQuote.quote}"
                  </div>
                  <div className="mt-3 text-gray-600 animate-slide-up">
                    — {selectedQuote.author}
                  </div>
                </div>
              </div>
            )}

            {!isLoggedIn ? (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 max-w-md mx-auto border border-white/50">
                <h2 className="text-3xl font-bold text-indigo-800 mb-6 text-center">
                  {isSignUp ? 'Create Account' : 'Welcome Back!'}
                </h2>
                
                {error && (
                  <div className="mb-4 p-3 bg-red-50 text-red-500 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <form onSubmit={isSignUp ? handleSignUp : handleLogin} className="space-y-6">
                  {isSignUp && (
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full p-3 border border-indigo-100 rounded-lg text-indigo-800 bg-white/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                  )}
                  
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full p-3 border border-indigo-100 rounded-lg text-indigo-800 bg-white/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
                      placeholder="Enter your email"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full p-3 border border-indigo-100 rounded-lg text-indigo-800 bg-white/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
                      placeholder={isSignUp ? "Choose a password" : "Enter your password"}
                      required
                    />
                  </div>

                  {isSignUp && (
                    <div>
                      <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        id="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full p-3 border border-indigo-100 rounded-lg text-indigo-800 bg-white/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300"
                        placeholder="Confirm your password"
                        required
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-3 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                  >
                    {isSignUp ? 'Sign Up' : 'Log In'}
                  </button>

                  <p className="text-center text-sm text-gray-600 mt-4">
                    {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
                    <button 
                      type="button"
                      onClick={toggleSignUp} 
                      className="text-indigo-600 hover:text-purple-600 font-medium transition-colors duration-300"
                    >
                      {isSignUp ? 'Log In' : 'Sign Up'}
                    </button>
                  </p>
                </form>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-lg p-8">
                {showFlashcards ? (
                  <div className="space-y-6">
                    <h2 className="text-2xl font-semibold text-gray-800 mb-6">
                      Your {language} {difficulty} Flashcards - {topic}
                    </h2>
                    {isGenerating ? (
                      <div className="flex flex-col items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mb-4"></div>
                        <p className="text-lg text-gray-600">Generating your personalized flashcards...</p>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {flashcards.map((card, index) => (
                          <div
                            key={index}
                            className={`bg-white border border-indigo-100 rounded-lg p-6 hover:shadow-md transition-all duration-300 ${
                              flippedCards.has(index) ? 'bg-indigo-50' : ''
                            }`}
                          >
                            <div className="flex justify-between items-center mb-4">
                              <h3 className="text-xl font-semibold text-indigo-800">Card {index + 1}</h3>
                              <button
                                onClick={() => {
                                  const newFlipped = new Set(flippedCards);
                                  if (newFlipped.has(index)) {
                                    newFlipped.delete(index);
                                  } else {
                                    newFlipped.add(index);
                                  }
                                  setFlippedCards(newFlipped);
                                }}
                                className="px-4 py-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-md transition-all duration-300"
                              >
                                Flip
                              </button>
                            </div>
                            <div className="text-lg text-gray-700 min-h-[60px] flex items-center">
                              {flippedCards.has(index) ? card.back : card.front}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex justify-between mt-6">
                      <button
                        onClick={() => {
                          setShowFlashcards(false);
                          setStep(1);
                        }}
                        className="text-indigo-600 hover:text-purple-600 transition-colors duration-300 flex items-center gap-2"
                      >
                        ← Create New Set
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {step === 1 && (
                      <div className="space-y-6">
                        <h2 className="text-2xl font-semibold text-gray-800 mb-6">Choose Your Language</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {['French', 'Spanish', 'German', 'Italian', 'Japanese', 'Chinese'].map((lang) => (
                            <button
                              key={lang}
                              onClick={() => {
                                setLanguage(lang);
                                setStep(2);
                              }}
                              className={`py-8 px-4 rounded-lg border-2 transition-all font-medium text-lg ${
                                language === lang
                                  ? 'border-indigo-500 bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 shadow-md'
                                  : 'border-indigo-100 hover:border-indigo-300 text-indigo-600 hover:bg-white/50 backdrop-blur-sm'
                              }`}
                            >
                              {lang}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {step === 2 && (
                      <div className="space-y-8 py-6">
                        <h2 className="text-3xl font-semibold text-indigo-800 mb-8">Select Your Topic</h2>
                        <input
                          type="text"
                          placeholder="Enter your study topic (e.g., Basic Greetings, Food, Travel)"
                          className="w-full py-5 px-4 border border-indigo-100 rounded-lg text-indigo-800 bg-white/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300 text-lg"
                          value={topic}
                          onChange={(e) => setTopic(e.target.value)}
                        />
                        <button
                          onClick={() => setStep(3)}
                          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 px-6 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5 text-lg"
                        >
                          Continue
                        </button>
                      </div>
                    )}

                    {step === 3 && (
                      <div className="space-y-8 py-6">
                        <h2 className="text-3xl font-semibold text-indigo-800 mb-8">Choose Difficulty Level</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {['Beginner', 'Intermediate', 'Advanced'].map((level) => (
                            <button
                              key={level}
                              onClick={() => {
                                if (isGenerating) return; // Prevent multiple clicks while generating
                                setDifficulty(level);
                                handleSubmit();
                              }}
                              disabled={isGenerating}
                              className={`py-8 px-4 rounded-lg border-2 transition-all font-medium text-lg ${
                                difficulty === level
                                  ? 'border-indigo-500 bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 shadow-md'
                                  : 'border-indigo-100 hover:border-indigo-300 text-indigo-600 hover:bg-white/50 backdrop-blur-sm'
                              } ${isGenerating ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              {isGenerating && difficulty === level ? (
                                <span className="flex items-center justify-center">
                                  <span className="mr-2">Generating...</span>
                                  <svg className="animate-spin h-5 w-5 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                </span>
                              ) : (
                                level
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
            )}
          </main>
        </div>
      )}
    </div>
  );
}