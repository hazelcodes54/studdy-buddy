'use client';
import { useState } from 'react';

interface LoginPageProps {
  onLogin: (isLoggedIn: boolean, name?: string, email?: string) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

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

    onLogin(true, user.name, email);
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
    onLogin(true, name, email);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-50 p-8 pt-12">
      <main className="max-w-4xl mx-auto relative pt-12">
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
                    <span className="text-3xl">🎓</span>
                  </div>
                  <h2 className="text-3xl font-bold text-white mb-2 drop-shadow-sm">
                    {isSignUp ? 'Join StudyBuddy' : 'Welcome Back'}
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
                    {error}
                  </div>
                )}

                <form onSubmit={isSignUp ? handleSignUp : handleLogin} className="space-y-6">
                  {isSignUp && (
                    <div className="group">
                      <label className="block text-sm font-semibold text-gray-700 mb-2 group-focus-within:text-indigo-600 transition-colors">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full p-4 border-2 border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300 text-gray-900 placeholder-gray-500 bg-gray-50 focus:bg-white"
                        placeholder="Enter your full name"
                      />
                    </div>
                  )}
                  
                  <div className="group">
                    <label className="block text-sm font-semibold text-gray-700 mb-2 group-focus-within:text-indigo-600 transition-colors">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full p-4 border-2 border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300 text-gray-900 placeholder-gray-500 bg-gray-50 focus:bg-white"
                      placeholder="Enter your email"
                    />
                  </div>

                  <div className="group">
                    <label className="block text-sm font-semibold text-gray-700 mb-2 group-focus-within:text-indigo-600 transition-colors">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full p-4 border-2 border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300 text-gray-900 placeholder-gray-500 bg-gray-50 focus:bg-white"
                      placeholder="Enter your password"
                    />
                  </div>

                  {isSignUp && (
                    <div className="group">
                      <label className="block text-sm font-semibold text-gray-700 mb-2 group-focus-within:text-indigo-600 transition-colors">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full p-4 border-2 border-gray-200 rounded-2xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300 text-gray-900 placeholder-gray-500 bg-gray-50 focus:bg-white"
                        placeholder="Confirm your password"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="group relative w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white p-4 rounded-2xl font-semibold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] overflow-hidden"
                  >
                    <span className="relative z-10">
                      {isSignUp ? 'Create Account' : 'Sign In'}
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-700 via-purple-700 to-pink-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </button>

                  <div className="text-center pt-4 border-t border-gray-100">
                    <p className="text-gray-600 mb-3">
                      {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsSignUp(!isSignUp)}
                      className="text-indigo-600 hover:text-purple-600 font-semibold transition-colors duration-300 hover:underline"
                    >
                      {isSignUp ? 'Sign In' : 'Sign Up'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Subtle shine effect */}
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-0 animate-shine-delayed pointer-events-none"></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}