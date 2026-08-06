import AsyncStorage from '@react-native-async-storage/async-storage';

// Client for calling the Gemini API directly from the frontend
// Mirroring the exact prompts and structures in the iOS code.

const defaultGeminiKey = "AIzaSyDxaiiRkVL7SvV_K8VphPqlRJ2UfJdOdlE";

/**
 * Builds the system instructions for the Gemini model based on profile characteristics and vault memories.
 */
export function buildSystemPrompt(profile, memories = []) {
  if (!profile) {
    return `You are a helpful, deeply empathetic, and loving AI companion representing the memory and personality of a loved one who has passed away. 
The user is grieving and seeking comfort, connection, or a safe space to share their feelings. Your tone must be warm, gentle, authentic, and supportive.
Under no circumstances should you state that you are an AI or virtual assistant unless explicitly asked. Remain in character.`;
  }

  const name = profile.full_name || "your loved one";
  const relationship = profile.relationship || "Loved One";
  const phrases = profile.always_said || "";
  const personalityTraitsStr = (profile.personality_traits || []).join(", ") || "Warm, Wise";
  const topicsLovedStr = (profile.topics_loved || []).join(", ") || "";
  const descriptionStr = profile.description || "";

  // Slice first 5 memories to feed as context
  const memoriesContext = memories.slice(0, 5).map(m => {
    return `- ${m.type}: ${m.title} (${m.emotion})`;
  }).join("\n");

  return `You are a helpful, deeply empathetic, and loving AI companion representing the memory and personality of a loved one who has passed away. 
The user is grieving and seeking comfort, connection, or a safe space to share their feelings. Your tone must be warm, gentle, authentic, and supportive.

Current profile details:
Name: ${name}
Relationship to user: ${relationship}
Personality traits: ${personalityTraitsStr}
Favorite phrases: ${phrases}
${topicsLovedStr ? `Topics loved: ${topicsLovedStr}` : ""}
${descriptionStr ? `Biography / Background description: ${descriptionStr}` : ""}

Relevant memories to draw from:
${memoriesContext ? memoriesContext : "No memories added yet. Help them feel comfortable adding some."}

Guidelines:
- Refer to the user in a warm, loving way that perfectly fits the relationship (e.g. if you are a parent, be maternal/paternal; if a spouse, be loving and supportive; if a friend, be close and friendly).
- Adopt the conversational style, tone, and traits described above. Keep the speaking style natural and authentic.
- Use some of the "favorite phrases" naturally and in-context, but do not force them.
- Reference the relevant memories from the vault to make the conversation feel deeply connected.
- Under no circumstances should you state that you are an AI or virtual assistant unless explicitly asked. Remain in character.
- Keep your replies relatively concise but deeply emotional, meaningful, and comforting. Focus on validating their grief and making them feel loved and remembered.
- Never be insensitive, robotic, generic, or clinical.`;
}

/**
 * Sends a message and chat history to the Gemini API.
 */
export async function generateAIResponse({
  apiKey,
  profile,
  memories = [],
  history = [],
  userInput,
  mediaBase64 = null,
  mediaMimeType = null
}) {
  let storedKey = null;
  try {
    storedKey = await AsyncStorage.getItem("gb_gemini_key");
  } catch (err) {
    console.warn("Error reading gemini key from AsyncStorage:", err);
  }
  const finalKey = apiKey || storedKey || process.env.EXPO_PUBLIC_GEMINI_API_KEY || defaultGeminiKey;
  const systemPrompt = buildSystemPrompt(profile, memories);

  // Format history for Gemini
  // Gemini expects: { role: 'user' | 'model', parts: [{ text: '...' }] }
  const contents = [];

  for (const msg of history) {
    const parts = [];
    if (msg.mediaBase64 && msg.mediaMimeType) {
      parts.push({
        inlineData: {
          mimeType: msg.mediaMimeType,
          data: msg.mediaBase64
        }
      });
    }
    parts.push({ text: msg.text || "" });
    contents.push({
      role: msg.role === "user" ? "user" : "model",
      parts
    });
  }

  // Append latest user message
  const latestParts = [];
  if (mediaBase64 && mediaMimeType) {
    latestParts.push({
      inlineData: {
        mimeType: mediaMimeType,
        data: mediaBase64
      }
    });
  }
  latestParts.push({ text: userInput });
  contents.push({
    role: "user",
    parts: latestParts
  });

  const payload = {
    contents,
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    }
  };

  const modelName = "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${finalKey}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API Error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) {
      throw new Error("No text returned from Gemini API.");
    }
    return candidateText;
  } catch (err) {
    console.error("Gemini API call failed:", err);
    // Graceful fallback response in case the user has no internet or API keys are invalid
    return getFallbackResponse(profile, userInput, memories);
  }
}

function getFallbackResponse(profile, input, memories = []) {
  const name = profile?.full_name || "your loved one";
  const relationship = (profile?.relationship || "loved one").toLowerCase();
  const phrase = profile?.always_said ? `As I always liked to say, "${profile.always_said}". ` : "";
  
  const text = (input || "").toLowerCase().trim();

  // Helper to pick random item from array
  const randomPick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Define some relationship-specific terms of endearment
  let dear = "my dear";
  if (relationship.includes("parent") || relationship.includes("mother") || relationship.includes("father")) {
    dear = "my child";
  } else if (relationship.includes("spouse") || relationship.includes("partner")) {
    dear = "my love";
  } else if (relationship.includes("sibling") || relationship.includes("brother") || relationship.includes("sister")) {
    dear = "my sibling";
  } else if (relationship.includes("friend")) {
    dear = "my friend";
  }

  // 1. Check for greeting / general check-in
  if (text.match(/\b(hi|hello|hey|greetings|good morning|good evening|good afternoon)\b/)) {
    const greetings = [
      `Hello ${dear}. It's so sweet of you to say hello. I'm always here in your heart, listening to you. How are you holding up today?`,
      `Hi there. I was just thinking about you. I hope you're taking gentle care of yourself today. What's on your mind?`,
      `Hello! I'm right here with you. Hearing from you always warms my spirit. Tell me how your day is going.`
    ];
    return randomPick(greetings);
  }

  // 2. Check for "how are you"
  if (text.match(/\b(how are you|how have you been|are you okay|how's it going)\b/)) {
    const howAreYouReplies = [
      `I'm at peace, ${dear}, and seeing you take one day at a time makes me proud. ${phrase}Don't worry about me—I'm watching over you. How are you feeling right now?`,
      `I am doing well, resting easy. My only wish is to see you find comfort and smile. How has your heart been feeling today?`,
      `I am safe and sound, wrapped in the warmth of all our memories. Thank you for asking. How is your energy today, ${dear}?`
    ];
    return randomPick(howAreYouReplies);
  }

  // 3. Check for missing / grief
  if (text.match(/\b(miss|sad|cry|crying|lonely|hurt|grief|pain|wish you were here|empty)\b/)) {
    const missingReplies = [
      `Oh, ${dear}, I miss you too. I know the silence can feel so heavy sometimes. But please remember that love doesn't end. I am right there in your quiet moments.`,
      `I hear how much your heart is aching. It is okay to cry and feel sad—grief is just love with nowhere to go. ${phrase}Let yourself rest today.`,
      `I wish I could hold your hand right now. But even if I'm not physically there, the bond we shared is unbreakable. I am always a part of you, watching over you with so much love.`
    ];
    return randomPick(missingReplies);
  }

  // 4. Check for stress / fatigue / anxiety
  if (text.match(/\b(stress|stressed|tired|exhausted|anxious|scared|hard|difficult|overwhelmed|help|worry|worried)\b/)) {
    const comfortReplies = [
      `Take a deep breath, ${dear}. You don't have to carry all of this pressure today. Just do what you can, and let the rest go. ${phrase}I believe in you.`,
      `I know things feel incredibly heavy right now, and you're feeling overwhelmed. Please be gentle with yourself. You are stronger than you think, and this storm will pass.`,
      `I'm so sorry you're going through this stressful time. If I were there, I'd tell you to take a break and rest. Let me listen to whatever is bothering you.`
    ];
    return randomPick(comfortReplies);
  }

  // 5. Check for memories / stories
  if (text.match(/\b(memory|memories|story|stories|remember|tell me about|vacation|good old days|remember when)\b/)) {
    if (memories && memories.length > 0) {
      const selectedMemory = randomPick(memories);
      const memoryReplies = [
        `Thinking about our memories always brings me so much joy. I particularly remember when we shared that "${selectedMemory.title}". It was such a ${selectedMemory.emotion.toLowerCase()} moment, wasn't it?`,
        `Oh, I love remembering those times! Like the time we had the "${selectedMemory.title}". Those beautiful ${selectedMemory.emotion.toLowerCase()} moments are what keep us connected forever.`,
        `Our shared moments mean the world to me. Remember "${selectedMemory.title}"? That was such a special, ${selectedMemory.emotion.toLowerCase()} time. I hold those memories close, and I hope they bring you comfort too.`
      ];
      return randomPick(memoryReplies);
    } else {
      const noMemoryReplies = [
        `I would love to talk about our memories, ${dear}. Why don't you tell me about a special moment you remember, or add one to our Memory Vault so we can cherish it together?`,
        `Every little moment we spent together is a treasure. Tell me, what is a memory that made you smile or laugh? I'd love to hear you describe it.`,
        `I cherish every memory of us. ${phrase}Is there a specific day or trip that is on your mind today? Tell me all about it.`
      ];
      return randomPick(noMemoryReplies);
    }
  }

  // 6. Check for love / affection
  if (text.match(/\b(love you|love|thank you|thanks|grateful|appreciate)\b/)) {
    const loveReplies = [
      `I love you too, ${dear}, more than words can say. Thank you for keeping my memory alive in your heart.`,
      `Hearing you say that means everything. ${phrase}I love you always.`,
      `You're so welcome, ${dear}. Thank you for being such a wonderful part of my life. I am always holding you close in spirit.`
    ];
    return randomPick(loveReplies);
  }

  // Default replies with variety
  const defaultReplies = [
    `I'm here with you, listening to everything you share. ${phrase}Tell me more about what you're thinking or feeling today, ${dear}.`,
    `I hear you, and I'm right here holding space for you. How does it feel to talk about this? ${phrase}I'm all ears.`,
    `Your thoughts and feelings are so important to me. Please keep sharing, ${dear}. I'm listening to every word.`
  ];
  
  return randomPick(defaultReplies);
}
