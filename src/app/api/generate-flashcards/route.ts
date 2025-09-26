import { NextResponse } from 'next/server';
import OpenAI from 'openai';

interface Flashcard {
  front: string;
  back: string;
}

interface FlashcardResponse {
  flashcards: Flashcard[];
}

// Initialize OpenAI client
console.log('Checking OpenAI API key:', process.env.OPENAI_API_KEY ? 'Key exists' : 'Key is missing');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function POST(request: Request) {
  console.log('Received flashcard generation request');
  
  try {
    // Parse and validate the request body
    const body = await request.json();
    console.log('Request body:', body);
    
    const { language, topic, difficulty } = body as { 
      language: string; 
      topic: string; 
      difficulty: string; 
    };
    
    console.log('Parsed parameters:', { language, topic, difficulty });

    // Validate required fields
    if (!language || !topic || !difficulty) {
      const missingFields = [];
      if (!language) missingFields.push('language');
      if (!topic) missingFields.push('topic');
      if (!difficulty) missingFields.push('difficulty');
      
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key is not configured');
      return NextResponse.json(
        { error: 'OpenAI API key is not configured. Please set the OPENAI_API_KEY environment variable.' },
        { status: 500 }
      );
    }

    try {
      console.log('Starting OpenAI API call...');
      // Create a detailed prompt based on the topic and difficulty
      const prompt = `Create 5 language learning flashcards for ${language} about ${topic}. 
      The level is ${difficulty}, so make sure the vocabulary is appropriate for that level.
      Format your response as a JSON object with this exact structure:
      {
        "flashcards": [
          {
            "front": "English word or phrase",
            "back": "Translation in ${language}"
          }
        ]
      }
      Make sure the translations are accurate and commonly used.
      If the topic is food, include common dishes, ingredients, or restaurant phrases.
      If the topic is greetings, include common social interactions.
      Adjust complexity based on the difficulty level:
      - Beginner: Basic, everyday words and simple phrases
      - Intermediate: More complex vocabulary and common expressions
      - Advanced: Idiomatic expressions and specialized vocabulary`;

      // Add delay between requests
      const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
      
      // Try up to 3 times with exponential backoff
      let lastError: any;
      let completion: OpenAI.Chat.ChatCompletion | undefined;
      
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          if (attempt > 0) {
            // Wait for increasing amounts of time between retries
            await delay(Math.pow(2, attempt) * 1000);
            console.log(`Retrying request (attempt ${attempt + 1})...`);
          }

          completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
              {
                role: "system",
                content: "You are a professional language teacher creating accurate flashcards. Always format responses as JSON with flashcards array."
              },
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.7,
          });
          
          // If we get here, the request succeeded
          break; // Exit the retry loop on success
        } catch (error: any) {
          console.log(`Attempt ${attempt + 1} failed:`, error.message);
          lastError = error;
          if (!error?.response?.status || error.response.status !== 429) {
            // Only retry on rate limit errors
            throw error;
          }
          if (attempt === 2) {
            // This was our last attempt
            throw new Error('Rate limit exceeded. Please try again in a few seconds.');
          }
        }
      }

      // Get the response content
      if (!completion) {
        throw new Error('Failed to get response from OpenAI');
      }
      const content = completion.choices[0].message.content;
      if (!content) {
        throw new Error('Empty response from OpenAI');
      }

      // Parse and validate the JSON response
      const parsedResponse = JSON.parse(content) as FlashcardResponse;
      
      if (!parsedResponse.flashcards || !Array.isArray(parsedResponse.flashcards)) {
        throw new Error('Invalid response format from OpenAI');
      }

      const generatedFlashcards = parsedResponse.flashcards.map(card => ({
        front: card.front.trim(),
        back: card.back.trim()
      }));

      // Return the AI-generated flashcards
      return NextResponse.json({
        flashcards: generatedFlashcards
      });
    } catch (aiError) {
      console.error('OpenAI API error:', aiError);
      let errorMessage = 'Failed to generate flashcards from AI';
      let shouldUseFallback = false;
      
      if (aiError instanceof Error) {
        console.error('Detailed error:', aiError.message);
        // Include more specific error message while being careful not to expose sensitive information
        if (aiError.message.includes('401')) {
          errorMessage = 'Invalid API key or authentication error';
        } else if (aiError.message.includes('429')) {
          errorMessage = 'Rate limit reached. Please wait 20 seconds before trying again, or consider upgrading to a paid API key for unlimited access.';
          shouldUseFallback = true;
        } else {
          errorMessage = 'Failed to generate flashcards from AI';
        }
      }
      
      // If we hit rate limits and we're in development, provide sample flashcards
      if (shouldUseFallback && process.env.NODE_ENV === 'development') {
        type FlashcardType = { front: string; back: string; };
        type TopicType = { [key: string]: FlashcardType[] };
        type LanguageType = { [key: string]: TopicType };
        
        const sampleFlashcards: LanguageType = {
          spanish: {
            greetings: [
              { front: "Hello", back: "Hola" },
              { front: "Good morning", back: "Buenos días" },
              { front: "Good night", back: "Buenas noches" },
              { front: "How are you?", back: "¿Cómo estás?" },
              { front: "Thank you", back: "Gracias" }
            ],
            food: [
              { front: "Water", back: "Agua" },
              { front: "Bread", back: "Pan" },
              { front: "Restaurant", back: "Restaurante" },
              { front: "Coffee", back: "Café" },
              { front: "Food", back: "Comida" }
            ]
          },
          french: {
            greetings: [
              { front: "Hello", back: "Bonjour" },
              { front: "Good morning", back: "Bon matin" },
              { front: "Good night", back: "Bonne nuit" },
              { front: "How are you?", back: "Comment allez-vous?" },
              { front: "Thank you", back: "Merci" }
            ],
            food: [
              { front: "Water", back: "Eau" },
              { front: "Bread", back: "Pain" },
              { front: "Restaurant", back: "Restaurant" },
              { front: "Coffee", back: "Café" },
              { front: "Food", back: "Nourriture" }
            ]
          }
        };

        const lang = language.toLowerCase();
        const t = topic.toLowerCase();
        if (sampleFlashcards[lang]?.[t]) {
          console.log('Using fallback flashcards for development');
          return NextResponse.json({
            flashcards: sampleFlashcards[lang][t],
            notice: 'Using sample flashcards due to rate limiting. Consider upgrading to a paid API key for custom flashcards.'
          });
        }
      }
      
      return NextResponse.json(
        { 
          error: errorMessage,
          suggestion: shouldUseFallback ? 'Consider upgrading to a paid API key for better service.' : undefined
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack trace'
    });
    
    // Check if it's an OpenAI API error
    if (error instanceof Error && 'status' in error) {
      console.error('OpenAI API Error Status:', (error as any).status);
      console.error('OpenAI API Error Message:', error.message);
    }

    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Failed to generate flashcards',
        details: process.env.NODE_ENV === 'development' ? String(error) : undefined
      },
      { status: 500 }
    );
  }
}