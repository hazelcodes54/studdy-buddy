'use client';
import { useState, useEffect } from 'react';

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

  const handleSubmit = async () => {
    // Will implement API call here later
    console.log({ language, topic, difficulty });
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Simple validation
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    // Here you would typically validate credentials with a backend
    // For now, we'll just check if the email exists in localStorage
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
    // Select a random quote
    setSelectedQuote(motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);
    // Hide welcome screen after 3 seconds
    setTimeout(() => {
      setShowWelcome(false);
    }, 5000);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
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

    // Store user in localStorage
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
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-8">
      <main className="max-w-4xl mx-auto relative">
        {isLoggedIn && (
          <div className="absolute top-0 right-0">
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 flex items-center gap-2 rounded-lg hover:bg-gray-100 transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 3a1 1 0 011 1v12a1 1 0 11-2 0V4a1 1 0 011-1zm7.707 3.293a1 1 0 010 1.414L9.414 9H17a1 1 0 110 2H9.414l1.293 1.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Logout
            </button>
          </div>
        )}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            AI Language Flashcards
          </h1>
          <p className="text-lg text-gray-600">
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
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-md mx-auto">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6 text-center">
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
                    className="w-full p-3 border rounded-lg text-gray-800"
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
                  className="w-full p-3 border rounded-lg text-gray-800"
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
                  className="w-full p-3 border rounded-lg text-gray-800"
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
                    className="w-full p-3 border rounded-lg text-gray-800"
                    placeholder="Confirm your password"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-blue-500 text-white p-3 rounded-lg hover:bg-blue-600 transition font-medium"
              >
                {isSignUp ? 'Sign Up' : 'Log In'}
              </button>

              <p className="text-center text-sm text-gray-600 mt-4">
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button 
                  type="button"
                  onClick={toggleSignUp} 
                  className="text-blue-500 hover:text-blue-600 font-medium"
                >
                  {isSignUp ? 'Log In' : 'Sign Up'}
                </button>
              </p>
            </form>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-8">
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
                    className={`p-4 rounded-lg border-2 transition-all text-gray-800 font-medium ${
                      language === lang
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Select Your Topic</h2>
              <input
                type="text"
                placeholder="Enter your study topic (e.g., Basic Greetings, Food, Travel)"
                className="w-full p-3 border rounded-lg text-gray-800"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
              <button
                onClick={() => setStep(3)}
                className="w-full bg-blue-500 text-white p-3 rounded-lg hover:bg-blue-600 transition"
              >
                Continue
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Choose Difficulty Level</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['Beginner', 'Intermediate', 'Advanced'].map((level) => (
                  <button
                    key={level}
                    onClick={() => {
                      setDifficulty(level);
                      handleSubmit();
                    }}
                    className={`p-4 rounded-lg border-2 transition-all text-gray-800 font-medium ${
                      difficulty === level
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          {step > 1 && (
            <button
              onClick={() => setStep(step - 1)}
              className="mt-6 text-blue-500 hover:text-blue-600"
            >
              ← Go Back
            </button>
          )}
        </div>
        )}
      </main>
    </div>
  );
}
