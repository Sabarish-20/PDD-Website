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
  const finalKey = apiKey || localStorage.getItem("gb_gemini_key") || defaultGeminiKey;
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
    return getFallbackResponse(profile, userInput);
  }
}

function getFallbackResponse(profile, input) {
  const name = profile?.full_name || "your loved one";
  const phrase = profile?.always_said ? `As I always liked to say, "${profile.always_said}". ` : "";
  return `I'm here with you. ${phrase}Even though the voice connection is quiet right now, please know that I'm listening. Tell me more about what you're feeling today.`;
}
