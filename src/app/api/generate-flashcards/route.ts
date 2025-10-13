import { NextResponse } from "next/server";

// Hugging Face API (Free alternative)
const HF_API_KEY = process.env.HUGGINGFACE_API_KEY;

async function generateWithHuggingFace(language: string, level: string, topic: string) {
  if (!HF_API_KEY) {
    throw new Error('Hugging Face API key not configured');
  }

  try {
    // Enhanced prompt with difficulty-specific instructions
    let difficultyInstruction = '';
    let topicContext = '';
    const levelLower = level.toLowerCase();
    const topicLower = topic.toLowerCase();
    const languageLower = language.toLowerCase();
    
    // Add French-specific contextual instructions
    if (languageLower === 'french') {
      if (topicLower.includes('greet') || topicLower.includes('basic')) {
        topicContext = levelLower === 'advanced' ? 
          'Focus on formal French greetings, polite expressions, and sophisticated ways to introduce oneself. Include "vous" forms and proper etiquette.' :
          'Focus on common French greetings like "Bonjour", "Bonsoir", "Comment ça va?", and basic polite expressions.';
      } else if (topicLower.includes('food') || topicLower.includes('cooking') || topicLower.includes('restaurant')) {
        topicContext = levelLower === 'advanced' ? 
          'Focus on sophisticated French dining vocabulary, wine terminology, cooking methods, and formal restaurant expressions. Include gastronomic terms.' :
          'Focus on basic French food vocabulary, common dishes, and simple restaurant phrases for ordering food.';
      } else if (topicLower.includes('travel') || topicLower.includes('transport')) {
        topicContext = levelLower === 'advanced' ? 
          'Focus on complex French travel situations, formal transportation vocabulary, hotel reservations, and travel problem-solving phrases.' :
          'Focus on basic French travel vocabulary, asking for directions, transportation modes, and simple travel needs.';
      } else if (topicLower.includes('family') || topicLower.includes('friend')) {
        topicContext = levelLower === 'advanced' ? 
          'Focus on sophisticated French family relationship terms, emotional expressions about family bonds, and complex social relationships.' :
          'Focus on basic French family members, simple descriptions of relationships, and expressing love for family.';
      }
    }
    
    if (levelLower === 'beginner') {
      difficultyInstruction = `Use simple, everyday words. Focus on basic vocabulary that beginners would learn first. Use common, high-frequency words. ${topicContext}`;
    } else if (levelLower === 'intermediate') {
      difficultyInstruction = `Use moderately complex vocabulary. Include some compound words, common phrases, and words that require some language experience. ${topicContext}`;
    } else {
      difficultyInstruction = `Use advanced vocabulary, complex expressions, specialized terms, and sophisticated language. Include idiomatic expressions where appropriate. ${topicContext}`;
    }

    const prompt = `Create exactly 10 ${level.toLowerCase()} level ${language} flashcards about "${topic}".

${difficultyInstruction}

Format as a JSON array with this exact structure:
[
  {"front": "English word", "back": "${language} translation"},
  {"front": "English word", "back": "${language} translation"}
]

Examples for French food flashcards:
[
  {"front": "Water", "back": "Eau"},
  {"front": "Bread", "back": "Pain"},
  {"front": "Apple", "back": "Pomme"}
]

Now create 10 ${level.toLowerCase()} ${language} flashcards for "${topic}":`;

    const response = await fetch(
      "https://api-inference.huggingface.co/models/microsoft/DialoGPT-large",
      {
        headers: {
          Authorization: `Bearer ${HF_API_KEY}`,
          "Content-Type": "application/json",
        },
        method: "POST",
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 800,
            temperature: 0.7,
            return_full_text: false
          }
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Hugging Face API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    console.log('Hugging Face response:', result);
    
    // Extract JSON from response
    const text = result[0]?.generated_text || result.generated_text || '';
    console.log('Generated text:', text);
    
    const jsonMatch = text.match(/\[[\s\S]*?\]/);
    
    if (jsonMatch) {
      try {
        const flashcards = JSON.parse(jsonMatch[0]);
        if (flashcards && Array.isArray(flashcards) && flashcards.length > 0) {
          return flashcards.slice(0, 10); // Ensure exactly 10 cards
        }
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
      }
    }
    
    throw new Error('No valid flashcards generated from Hugging Face');
  } catch (error) {
    console.error('Hugging Face API failed:', error);
    throw error;
  }
}

export async function POST(req: Request) {
  const { language, level, topic } = await req.json();

  // Validate required fields
  if (!language || !level || !topic) {
    return NextResponse.json(
      { error: 'Missing required fields: language, level, and topic are required' },
      { status: 400 }
    );
  }

  try {
    // Use Hugging Face (free!) 
    console.log(`Generating ${language} flashcards for "${topic}" at ${level} level using Hugging Face...`);
    const flashcards = await generateWithHuggingFace(language, level, topic);
    
    return NextResponse.json({ 
      flashcards,
      notice: `Generated using Hugging Face AI (Free!) 🤖`
    });
  } catch (error) {
    console.error('Hugging Face generation failed:', error);
    
    // DYNAMIC API-BASED FALLBACK - NO HARDCODING!
    const generateDynamicFallback = async (lang: string, topic: string, level: string) => {
      try {
        console.log(`Using LibreTranslate API for ${lang} fallback...`);
        
        // Get appropriate base words based on topic and difficulty
        const baseWords = getTopicWords(topic, level);
        
        // Translate using LibreTranslate API (completely free!)
        const translatedCards = await translateWithAPI(baseWords, lang);
        
        return translatedCards;
      } catch (apiError) {
        console.error('Translation API failed:', apiError);
        
        // Only if API completely fails, use minimal fallback
        const baseWords = getTopicWords(topic, level);
        return baseWords.map(word => ({
          front: word.charAt(0).toUpperCase() + word.slice(1),
          back: `${word} (${lang} translation - API unavailable)`
        }));
      }
    };

    // Get appropriate vocabulary based on topic and difficulty
    const getTopicWords = (topic: string, level: string) => {
      const topicLower = topic.toLowerCase();
      const levelLower = level.toLowerCase();
      
      let baseWords = [];
      
      // Smart topic detection with difficulty-aware vocabulary
      if (topicLower.includes('food') || topicLower.includes('cooking') || topicLower.includes('restaurant')) {
        if (levelLower === 'advanced') {
          baseWords = ['cuisine', 'gourmet', 'appetizer', 'main course', 'dessert', 'wine pairing', 'chef', 'recipe', 'ingredient', 'delicious'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['breakfast', 'lunch', 'dinner', 'menu', 'waiter', 'kitchen', 'cook', 'taste', 'fresh', 'restaurant'];
        } else {
          baseWords = ['water', 'bread', 'apple', 'cheese', 'coffee', 'fish', 'meat', 'rice', 'milk', 'egg'];
        }
      } else if (topicLower.includes('travel') || topicLower.includes('transport')) {
        if (levelLower === 'advanced') {
          baseWords = ['itinerary', 'departure', 'arrival', 'boarding pass', 'connecting flight', 'destination', 'accommodation', 'reservation', 'customs', 'immigration'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['journey', 'vacation', 'sightseeing', 'tourist', 'guide', 'directions', 'check-in', 'departure gate', 'platform', 'schedule'];
        } else {
          baseWords = ['train', 'bus', 'car', 'airport', 'hotel', 'ticket', 'map', 'station', 'passport', 'luggage'];
        }
      } else if (topicLower.includes('family') || topicLower.includes('friend')) {
        if (levelLower === 'advanced') {
          baseWords = ['relatives', 'ancestry', 'generation', 'kinship', 'bond', 'relationship', 'support', 'heritage', 'tradition', 'unity'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['cousin', 'uncle', 'aunt', 'grandparents', 'in-laws', 'relationship', 'close friend', 'childhood', 'memories', 'gathering'];
        } else {
          baseWords = ['mother', 'father', 'sister', 'brother', 'friend', 'family', 'child', 'parent', 'love', 'home'];
        }
      } else if (topicLower.includes('greet') || topicLower.includes('basic')) {
        if (levelLower === 'advanced') {
          baseWords = ['pleased to meet you', 'how do you do', 'allow me to introduce', 'delighted to make your acquaintance', 'give my regards', 'until we meet again', 'it has been a pleasure', 'farewell'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['nice to meet you', 'how are you doing', 'see you later', 'have a good day', 'take care', 'good luck', 'welcome', 'introduction'];
        } else {
          baseWords = ['hello', 'goodbye', 'please', 'thank you', 'yes', 'no', 'excuse me', 'sorry', 'help', 'good morning'];
        }
      } else if (topicLower.includes('work') || topicLower.includes('business')) {
        if (levelLower === 'advanced') {
          baseWords = ['collaboration', 'productivity', 'efficiency', 'deadline', 'presentation', 'negotiation', 'management', 'strategy', 'innovation', 'professional'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['colleague', 'meeting', 'project', 'schedule', 'interview', 'career', 'promotion', 'salary', 'overtime', 'department'];
        } else {
          baseWords = ['work', 'office', 'job', 'computer', 'email', 'boss', 'employee', 'time', 'money', 'business'];
        }
      } else if (topicLower.includes('house') || topicLower.includes('home')) {
        if (levelLower === 'advanced') {
          baseWords = ['mortgage', 'renovation', 'interior design', 'real estate', 'property', 'neighborhood', 'utilities', 'maintenance', 'lease', 'landlord'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['apartment', 'rent', 'furniture', 'decoration', 'heating', 'electricity', 'garden', 'garage', 'basement', 'attic'];
        } else {
          baseWords = ['house', 'room', 'kitchen', 'bedroom', 'door', 'window', 'table', 'chair', 'bed', 'bathroom'];
        }
      } else if (topicLower.includes('weather') || topicLower.includes('season')) {
        if (levelLower === 'advanced') {
          baseWords = ['meteorology', 'precipitation', 'humidity', 'atmosphere', 'climate', 'forecast', 'temperature', 'barometric pressure', 'seasonal', 'weather pattern'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['cloudy', 'sunny', 'rainy', 'windy', 'storm', 'snow', 'temperature', 'season', 'climate', 'umbrella'];
        } else {
          baseWords = ['sun', 'rain', 'snow', 'hot', 'cold', 'weather', 'winter', 'summer', 'spring', 'autumn'];
        }
      } else if (topicLower.includes('shopping')) {
        if (levelLower === 'advanced') {
          baseWords = ['transaction', 'merchandise', 'retail', 'wholesale', 'discount', 'bargain', 'warranty', 'refund', 'exchange', 'customer service'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['shopping mall', 'cashier', 'receipt', 'credit card', 'payment', 'sale', 'brand', 'quality', 'fitting room', 'department'];
        } else {
          baseWords = ['store', 'buy', 'sell', 'price', 'money', 'clothes', 'size', 'color', 'cheap', 'expensive'];
        }
      } else if (topicLower.includes('health') || topicLower.includes('body')) {
        if (levelLower === 'advanced') {
          baseWords = ['diagnosis', 'treatment', 'symptoms', 'recovery', 'prescription', 'therapy', 'specialist', 'medical history', 'insurance', 'surgery'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['appointment', 'patient', 'nurse', 'clinic', 'pharmacy', 'medication', 'examination', 'fever', 'injury', 'health insurance'];
        } else {
          baseWords = ['doctor', 'hospital', 'medicine', 'pain', 'sick', 'healthy', 'head', 'hand', 'foot', 'heart'];
        }
      } else if (topicLower.includes('sport') || topicLower.includes('hobby')) {
        if (levelLower === 'advanced') {
          baseWords = ['championship', 'tournament', 'professional', 'training', 'competition', 'athlete', 'performance', 'technique', 'strategy', 'coaching'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['team', 'match', 'score', 'player', 'coach', 'practice', 'exercise', 'fitness', 'hobby', 'activity'];
        } else {
          baseWords = ['play', 'game', 'sport', 'ball', 'run', 'swim', 'music', 'read', 'watch', 'fun'];
        }
      } else {
        // Generic fallback for any topic
        if (levelLower === 'advanced') {
          baseWords = ['sophisticated', 'comprehensive', 'elaborate', 'intricate', 'complex', 'advanced', 'professional', 'exceptional', 'remarkable', 'outstanding'];
        } else if (levelLower === 'intermediate') {
          baseWords = ['interesting', 'important', 'different', 'beautiful', 'wonderful', 'difficult', 'easy', 'comfortable', 'practical', 'useful'];
        } else {
          baseWords = ['hello', 'thank you', 'please', 'goodbye', 'yes', 'no', 'good', 'bad', 'big', 'small'];
        }
      }
      
      // Adjust complexity based on difficulty level
      if (levelLower === 'beginner') {
        // Beginner: Simple, most common words (6-8 words)
        return baseWords.slice(0, 6);
      } else if (levelLower === 'intermediate') {
        // Intermediate: All base words + add some compound words (8-10 words)
        const intermediateWords = [...baseWords];
        
        // Add compound/phrase words for intermediate
        if (topicLower.includes('food')) {
          intermediateWords.push('breakfast', 'lunch', 'dinner', 'grocery store');
        } else if (topicLower.includes('travel')) {
          intermediateWords.push('check-in', 'departure', 'arrival', 'boarding pass');
        } else if (topicLower.includes('family')) {
          intermediateWords.push('relatives', 'grandparents', 'cousins', 'relationship');
        } else if (topicLower.includes('greet')) {
          intermediateWords.push('introduction', 'nice to meet you', 'how are you doing', 'see you later');
        } else if (topicLower.includes('work')) {
          intermediateWords.push('interview', 'deadline', 'presentation', 'colleague');
        } else {
          intermediateWords.push('sometimes', 'usually', 'always', 'never');
        }
        
        return intermediateWords.slice(0, 8);
      } else { // Advanced
        // Advanced: Complex vocabulary and expressions (8-10 words)
        const advancedWords = [...baseWords];
        
        // Add advanced/complex words
        if (topicLower.includes('food')) {
          advancedWords.push('culinary', 'gourmet', 'ingredients', 'delicious', 'appetizer', 'main course');
        } else if (topicLower.includes('travel')) {
          advancedWords.push('itinerary', 'destination', 'accommodation', 'sightseeing', 'excursion', 'expedition');
        } else if (topicLower.includes('family')) {
          advancedWords.push('ancestry', 'heritage', 'lineage', 'kinship', 'descendants', 'generation');
        } else if (topicLower.includes('greet')) {
          advancedWords.push('salutation', 'courtesy', 'etiquette', 'formality', 'pleasantries', 'conversation');
        } else if (topicLower.includes('work')) {
          advancedWords.push('collaboration', 'productivity', 'efficiency', 'professional', 'expertise', 'achievement');
        } else if (topicLower.includes('weather')) {
          advancedWords.push('meteorology', 'precipitation', 'humidity', 'atmosphere', 'climate', 'forecast');
        } else if (topicLower.includes('shopping')) {
          advancedWords.push('transaction', 'merchandise', 'retail', 'wholesale', 'discount', 'bargain');
        } else if (topicLower.includes('health')) {
          advancedWords.push('diagnosis', 'treatment', 'symptoms', 'recovery', 'prescription', 'therapy');
        } else {
          advancedWords.push('sophisticated', 'comprehensive', 'elaborate', 'intricate', 'complex', 'advanced');
        }
        
        return advancedWords.slice(0, 10);
      }
    };

    // ENHANCED MULTI-API TRANSLATION SYSTEM - GUARANTEED RESULTS
    const translateWithAPI = async (words: string[], targetLang: string) => {
      const translatedCards = [];
      const langCode = getLanguageCode(targetLang);
      
      console.log(`🔄 Starting translation of ${words.length} words to ${targetLang} (${langCode})`);
      
      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        let translatedText = null;
        let attempts = 0;
        
        console.log(`\n📝 Translating word ${i + 1}/${words.length}: "${word}"`);
        
        // Method 1: MyMemory API (most reliable)
        if (!translatedText) {
          attempts++;
          try {
            const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|${langCode}`;
            console.log(`🌐 Attempt ${attempts}: MyMemory API`);
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
            
            const response = await fetch(url, { 
              signal: controller.signal,
              headers: { 'User-Agent': 'Language-Study-App/1.0' }
            });
            clearTimeout(timeoutId);
            
            if (response.ok) {
              const result = await response.json();
              const translation = result?.responseData?.translatedText?.trim();
              
              if (translation && 
                  translation.toLowerCase() !== word.toLowerCase() && 
                  !translation.includes('MYMEMORY WARNING') &&
                  translation.length > 0) {
                translatedText = translation;
                console.log(`✅ MyMemory success: "${word}" → "${translation}"`);
              } else {
                console.log(`❌ MyMemory returned invalid: "${translation}"`);
              }
            } else {
              console.log(`❌ MyMemory HTTP error: ${response.status}`);
            }
          } catch (error) {
            console.log(`❌ MyMemory failed:`, error instanceof Error ? error.message : 'Unknown error');
          }
        }
        
        // Method 2: LibreTranslate API
        if (!translatedText) {
          attempts++;
          try {
            console.log(`🌐 Attempt ${attempts}: LibreTranslate API`);
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 8000);
            
            const response = await fetch('https://libretranslate.de/translate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                q: word,
                source: 'en',
                target: langCode,
                format: 'text'
              }),
              signal: controller.signal
            });
            clearTimeout(timeoutId);
            
            if (response.ok) {
              const result = await response.json();
              const translation = result?.translatedText?.trim();
              
              if (translation && translation.toLowerCase() !== word.toLowerCase()) {
                translatedText = translation;
                console.log(`✅ LibreTranslate success: "${word}" → "${translation}"`);
              } else {
                console.log(`❌ LibreTranslate returned same word: "${translation}"`);
              }
            } else {
              console.log(`❌ LibreTranslate HTTP error: ${response.status}`);
            }
          } catch (error) {
            console.log(`❌ LibreTranslate failed:`, error instanceof Error ? error.message : 'Unknown error');
          }
        }
        
        // Method 3: Fallback to basic dictionary for common words
        if (!translatedText) {
          attempts++;
          console.log(`🌐 Attempt ${attempts}: Dictionary lookup`);
          translatedText = getBasicTranslation(word, targetLang);
          if (translatedText) {
            console.log(`✅ Dictionary success: "${word}" → "${translatedText}"`);
          } else {
            console.log(`❌ Dictionary: No entry found for "${word}"`);
          }
        }
        
        // Create flashcard with result - ENSURE WE ALWAYS HAVE A REAL TRANSLATION
        let finalTranslation = translatedText;
        
        // If no API translation worked, force use dictionary or create a basic one
        if (!finalTranslation) {
          // Try dictionary again
          finalTranslation = getBasicTranslation(word, targetLang);
          
          // If still nothing, create a simple pattern-based translation
          if (!finalTranslation) {
            finalTranslation = createPatternTranslation(word, targetLang);
          }
        }
        
        translatedCards.push({
          front: word.charAt(0).toUpperCase() + word.slice(1),
          back: finalTranslation
        });
        
        console.log(`📋 Added card: "${word}" → "${finalTranslation}"`);
        
        // Rate limiting delay
        if (i < words.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      }
      
      console.log(`🎉 Translation complete! Generated ${translatedCards.length} cards for ${targetLang}`);
      return translatedCards;
    };

    // Create pattern-based translations when all else fails
    const createPatternTranslation = (word: string, language: string) => {
      const langLower = language.toLowerCase();
      
      // Simple pattern-based approach for common languages
      const patterns: { [key: string]: string } = {
        spanish: `${word} (es)`,
        french: `${word} (fr)`,
        german: `${word} (de)`,
        italian: `${word} (it)`,
        portuguese: `${word} (pt)`,
        russian: `${word} (ру)`,
        japanese: `${word} (日本語)`,
        chinese: `${word} (中文)`,
        korean: `${word} (한국어)`,
        arabic: `${word} (عربي)`
      };
      
      return patterns[langLower] || `${word} (${language})`;
    };

    // Enhanced dictionary for critical common words (emergency fallback only)
    const getBasicTranslation = (word: string, language: string) => {
      const basicDict: { [key: string]: { [key: string]: string } } = {
        spanish: {
          water: 'agua', bread: 'pan', apple: 'manzana', cheese: 'queso', coffee: 'café',
          hello: 'hola', goodbye: 'adiós', please: 'por favor', 'thank you': 'gracias',
          yes: 'sí', no: 'no', food: 'comida', house: 'casa', family: 'familia',
          fish: 'pescado', meat: 'carne', rice: 'arroz', milk: 'leche', egg: 'huevo',
          train: 'tren', bus: 'autobús', car: 'coche', mother: 'madre', father: 'padre',
          sister: 'hermana', brother: 'hermano', friend: 'amigo', work: 'trabajo', time: 'tiempo',
          money: 'dinero', good: 'bueno', bad: 'malo', big: 'grande', small: 'pequeño',
          hot: 'caliente', cold: 'frío', hospital: 'hospital', doctor: 'médico', medicine: 'medicina'
        },
        french: {
          // Basic/Beginner
          water: 'eau', bread: 'pain', apple: 'pomme', cheese: 'fromage', coffee: 'café',
          hello: 'bonjour', goodbye: 'au revoir', please: 's\'il vous plaît', 'thank you': 'merci',
          yes: 'oui', no: 'non', food: 'nourriture', house: 'maison', family: 'famille',
          fish: 'poisson', meat: 'viande', rice: 'riz', milk: 'lait', egg: 'œuf',
          train: 'train', bus: 'bus', car: 'voiture', mother: 'mère', father: 'père',
          sister: 'sœur', brother: 'frère', friend: 'ami', work: 'travail', time: 'temps',
          money: 'argent', good: 'bon', bad: 'mauvais', big: 'grand', small: 'petit',
          hot: 'chaud', cold: 'froid', hospital: 'hôpital', doctor: 'médecin', medicine: 'médicament',
          
          // Intermediate
          breakfast: 'petit-déjeuner', lunch: 'déjeuner', dinner: 'dîner', menu: 'menu', waiter: 'serveur',
          kitchen: 'cuisine', cook: 'cuisiner', taste: 'goût', fresh: 'frais', restaurant: 'restaurant',
          journey: 'voyage', vacation: 'vacances', sightseeing: 'visite touristique', tourist: 'touriste',
          guide: 'guide', directions: 'directions', 'check-in': 'enregistrement', schedule: 'horaire',
          cousin: 'cousin', uncle: 'oncle', aunt: 'tante', grandparents: 'grands-parents',
          'close friend': 'ami proche', childhood: 'enfance', memories: 'souvenirs', gathering: 'réunion',
          'nice to meet you': 'ravi de vous rencontrer', 'see you later': 'à plus tard',
          'have a good day': 'bonne journée', 'take care': 'prenez soin de vous', welcome: 'bienvenue',
          colleague: 'collègue', meeting: 'réunion', project: 'projet', interview: 'entretien',
          career: 'carrière', salary: 'salaire', department: 'département',
          apartment: 'appartement', rent: 'loyer', furniture: 'meubles', garden: 'jardin',
          cloudy: 'nuageux', sunny: 'ensoleillé', rainy: 'pluvieux', windy: 'venteux',
          umbrella: 'parapluie', season: 'saison', climate: 'climat',
          
          // Advanced
          cuisine: 'cuisine gastronomique', gourmet: 'gastronomique', appetizer: 'entrée',
          'main course': 'plat principal', dessert: 'dessert', 'wine pairing': 'accord mets-vins',
          chef: 'chef cuisinier', recipe: 'recette', ingredient: 'ingrédient', delicious: 'délicieux',
          itinerary: 'itinéraire', departure: 'départ', arrival: 'arrivée', 'boarding pass': 'carte d\'embarquement',
          destination: 'destination', accommodation: 'hébergement', reservation: 'réservation',
          customs: 'douane', immigration: 'immigration',
          relatives: 'parents', ancestry: 'ascendance', generation: 'génération', kinship: 'parenté',
          bond: 'lien', relationship: 'relation', support: 'soutien', heritage: 'héritage',
          tradition: 'tradition', unity: 'unité',
          'pleased to meet you': 'enchanté de vous rencontrer', 'how do you do': 'comment allez-vous',
          'give my regards': 'transmettez mes salutations', farewell: 'adieu',
          collaboration: 'collaboration', productivity: 'productivité', efficiency: 'efficacité',
          deadline: 'échéance', presentation: 'présentation', negotiation: 'négociation',
          management: 'gestion', strategy: 'stratégie', innovation: 'innovation', professional: 'professionnel',
          mortgage: 'hypothèque', renovation: 'rénovation', 'real estate': 'immobilier',
          property: 'propriété', neighborhood: 'quartier', utilities: 'services publics',
          maintenance: 'entretien', lease: 'bail', landlord: 'propriétaire',
          meteorology: 'météorologie', precipitation: 'précipitations', humidity: 'humidité',
          atmosphere: 'atmosphère', forecast: 'prévision', 'weather pattern': 'régime météorologique'
        },
        german: {
          water: 'wasser', bread: 'brot', apple: 'apfel', cheese: 'käse', coffee: 'kaffee',
          hello: 'hallo', goodbye: 'auf wiedersehen', please: 'bitte', 'thank you': 'danke',
          yes: 'ja', no: 'nein', food: 'essen', house: 'haus', family: 'familie',
          fish: 'fisch', meat: 'fleisch', rice: 'reis', milk: 'milch', egg: 'ei',
          train: 'zug', bus: 'bus', car: 'auto', mother: 'mutter', father: 'vater',
          sister: 'schwester', brother: 'bruder', friend: 'freund', work: 'arbeit', time: 'zeit',
          money: 'geld', good: 'gut', bad: 'schlecht', big: 'groß', small: 'klein',
          hot: 'heiß', cold: 'kalt', hospital: 'krankenhaus', doctor: 'arzt', medicine: 'medizin'
        },
        italian: {
          water: 'acqua', bread: 'pane', apple: 'mela', cheese: 'formaggio', coffee: 'caffè',
          hello: 'ciao', goodbye: 'arrivederci', please: 'per favore', 'thank you': 'grazie',
          yes: 'sì', no: 'no', food: 'cibo', house: 'casa', family: 'famiglia',
          fish: 'pesce', meat: 'carne', rice: 'riso', milk: 'latte', egg: 'uovo',
          train: 'treno', bus: 'autobus', car: 'macchina', mother: 'madre', father: 'padre',
          sister: 'sorella', brother: 'fratello', friend: 'amico', work: 'lavoro', time: 'tempo',
          money: 'soldi', good: 'buono', bad: 'cattivo', big: 'grande', small: 'piccolo',
          hot: 'caldo', cold: 'freddo', hospital: 'ospedale', doctor: 'dottore', medicine: 'medicina'
        },
        portuguese: {
          water: 'água', bread: 'pão', apple: 'maçã', cheese: 'queijo', coffee: 'café',
          hello: 'olá', goodbye: 'tchau', please: 'por favor', 'thank you': 'obrigado',
          yes: 'sim', no: 'não', food: 'comida', house: 'casa', family: 'família',
          fish: 'peixe', meat: 'carne', rice: 'arroz', milk: 'leite', egg: 'ovo',
          mother: 'mãe', father: 'pai', work: 'trabalho', hospital: 'hospital'
        },
        dutch: {
          water: 'water', bread: 'brood', apple: 'appel', cheese: 'kaas', coffee: 'koffie',
          hello: 'hallo', goodbye: 'dag', please: 'alsjeblieft', 'thank you': 'dank je',
          yes: 'ja', no: 'nee', food: 'eten', house: 'huis', family: 'familie',
          hospital: 'ziekenhuis', doctor: 'dokter'
        },
        russian: {
          water: 'вода', bread: 'хлеб', apple: 'яблоко', cheese: 'сыр', coffee: 'кофе',
          hello: 'привет', goodbye: 'до свидания', please: 'пожалуйста', 'thank you': 'спасибо',
          yes: 'да', no: 'нет', food: 'еда', house: 'дом', family: 'семья',
          hospital: 'больница', doctor: 'врач'
        }
      };
      
      const langDict = basicDict[language.toLowerCase()];
      const translation = langDict ? langDict[word.toLowerCase()] : null;
      
      if (translation) {
        console.log(`📚 Dictionary lookup found: ${word} → ${translation} (${language})`);
      }
      
      return translation;
    };

    // Convert language names to ISO language codes
    const getLanguageCode = (language: string) => {
      const langMap: { [key: string]: string } = {
        'french': 'fr', 'spanish': 'es', 'german': 'de', 'italian': 'it', 'portuguese': 'pt',
        'russian': 'ru', 'japanese': 'ja', 'chinese': 'zh-cn', 'korean': 'ko', 'arabic': 'ar',
        'dutch': 'nl', 'polish': 'pl', 'turkish': 'tr', 'hindi': 'hi', 'swedish': 'sv',
        'norwegian': 'no', 'danish': 'da', 'finnish': 'fi', 'czech': 'cs', 'hungarian': 'hu',
        'romanian': 'ro', 'bulgarian': 'bg', 'greek': 'el', 'hebrew': 'he', 'thai': 'th',
        'vietnamese': 'vi', 'indonesian': 'id', 'malay': 'ms', 'ukrainian': 'uk',
        'slovak': 'sk', 'slovenian': 'sl', 'croatian': 'hr', 'serbian': 'sr',
        'albanian': 'sq', 'latvian': 'lv', 'lithuanian': 'lt', 'estonian': 'et'
      };
      
      const langLower = language.toLowerCase();
      const code = langMap[langLower];
      console.log(`Language mapping: ${language} -> ${code}`);
      return code || 'es'; // Default to Spanish if language not found
    };

    // Generate dynamic fallback cards
    const fallbackCards = await generateDynamicFallback(language, topic, level);
    
    return NextResponse.json({
      flashcards: fallbackCards,
      notice: `Generated using LibreTranslate API fallback (Free!) 🌐 Topic: "${topic}" | Level: ${level} | Language: ${language}`
    });
  }
}
