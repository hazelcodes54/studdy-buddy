# Free API Setup Guide

## Option 1: Hugging Face (Recommended - Free!)

1. **Sign up for free**: https://huggingface.co/join
2. **Get your API key**: https://huggingface.co/settings/tokens
   - Click "New token"
   - Name it "flashcard-app"
   - Set type to "Read"
   - Copy the token (starts with `hf_`)
3. **Add to your .env.local**:
   ```
   HUGGINGFACE_API_KEY=hf_your_actual_token_here
   ```

## Option 2: Groq (Fast & Free Tier)

1. **Sign up**: https://console.groq.com/
2. **Get API key**: https://console.groq.com/keys
3. **Add to .env.local**:
   ```
   GROQ_API_KEY=gsk_your_key_here
   ```

## Option 3: Ollama (Run Locally - No API needed!)

1. **Install Ollama**: https://ollama.ai/download
2. **Run a model**:
   ```bash
   ollama pull llama2
   ollama serve
   ```
3. **No API key needed** - runs on your computer!

## Current Setup

✅ **Hugging Face integration** is ready
✅ **Comprehensive fallback system** with real translations for:
   - French (Food & Greetings)
   - Spanish (Food & Greetings)  
   - German (Food & Greetings)
✅ **Works offline** with fallback translations

## Test It

1. Get a free Hugging Face token
2. Add it to `.env.local`
3. Restart your dev server
4. Try generating flashcards!

If the API fails, you'll still get proper translations from the fallback system.