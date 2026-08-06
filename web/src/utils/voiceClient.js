import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';

// Lazy load native dependencies to avoid bundling issues on web
let Audio, Speech;
if (Platform.OS !== 'web') {
  try {
    Audio = require('expo-av').Audio;
    Speech = require('expo-speech');
  } catch (e) {
    console.warn("Failed to load native audio/speech dependencies", e);
  }
}

const DEFAULT_QWEN_MALE_VOICE = "longwan";
const DEFAULT_QWEN_FEMALE_VOICE = "longanyang";

// Helper to convert base64 to Blob (Web only)
function base64ToBlob(base64, mimeType) {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

/**
 * Uploads audio to Supabase storage or tmpfiles.org as fallback to get a public URL.
 */
async function getPublicAudioUrl(audioBase64OrUri, fileName) {
  const fileExt = fileName ? fileName.split('.').pop() : 'mp3';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
  const contentType = `audio/${fileExt}`;

  let uploadBody;

  if (Platform.OS === 'web') {
    const cleanBase64 = audioBase64OrUri.includes('base64,') 
      ? audioBase64OrUri.split('base64,')[1] 
      : audioBase64OrUri;
    uploadBody = base64ToBlob(cleanBase64, contentType);
  } else {
    // Native mobile: audioBase64OrUri is a local file URI
    uploadBody = {
      uri: audioBase64OrUri,
      name: uniqueName,
      type: contentType
    };
  }

  // Try Supabase Storage first
  try {
    const { data, error } = await supabase.storage
      .from('voices')
      .upload(uniqueName, uploadBody, {
        contentType,
        upsert: true
      });

    if (!error && data) {
      const { data: { publicUrl } } = supabase.storage
        .from('voices')
        .getPublicUrl(uniqueName);
      if (publicUrl) return publicUrl;
    }
  } catch (err) {
    console.warn("Supabase storage upload failed, attempting fallback to temporary public upload:", err);
  }

  // Fallback to tmpfiles.org (only works easily with Blob/File on web)
  if (Platform.OS === 'web') {
    const formData = new FormData();
    formData.append('file', uploadBody, uniqueName);

    try {
      const response = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        const resData = await response.json();
        const previewUrl = resData.data?.url;
        if (previewUrl) {
          return previewUrl.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
        }
      }
    } catch (e) {
      console.warn("Temp upload failed:", e);
    }
  }

  throw new Error('Failed to upload audio to a public URL.');
}

/**
 * Polls the customization API to verify when the voice status becomes 'OK'.
 */
async function waitForVoiceReady(voiceId, apiKey, customURL) {
  let url = 'https://dashscope.aliyuncs.com/api/v1/services/audio/tts/customization';
  if (customURL) {
    url = customURL.includes('dashscope') 
      ? `${customURL}/api/v1/services/audio/tts/customization` 
      : `${customURL}/v1/voices/add`;
  }

  const payload = {
    model: "voice-enrollment",
    input: {
      action: "query_voice",
      voice_id: voiceId
    }
  };

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  };

  const maxAttempts = 15; // 30 seconds max
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    console.log(`Polling voice status (attempt ${attempt + 1}/${maxAttempts})...`);
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const data = await response.json();
        const status = data.output?.status || data.status || data.output?.voice_info?.status;
        console.log(`Voice status: ${status}`);
        
        if (status === 'OK') {
          console.log("Voice is ready for synthesis!");
          return true;
        } else if (status === 'UNDEPLOYED' || status === 'FAIL' || status === 'FAILED') {
          throw new Error(`Voice creation failed on engine with status: ${status}`);
        }
      }
    } catch (err) {
      console.warn("Error polling voice status:", err);
    }
  }

  console.warn("Voice did not become ready in 30 seconds. Continuing anyway.");
  return false;
}

/**
 * Clones a voice using DashScope customization API.
 */
export async function cloneVoice(name, audioBase64OrUri, fileName) {
  const apiKey = await AsyncStorage.getItem('gb_voice_key') || 'sk-ws-H.DMMIEPM.ybUa.MEQCIEWJbtr-geg5DfFzATU2abrAqKUOdVuABVV1Fsunw0KhAiB8-s6bUTvCsR9Smmho-hxlLpD3gA0FDSOnyKhr_ql-7A';
  const customURL = await AsyncStorage.getItem('gb_voice_url') || '';

  if (!audioBase64OrUri) {
    return `gb-voice-${Math.random().toString(36).substr(2, 9)}`;
  }

  try {
    const publicUrl = await getPublicAudioUrl(audioBase64OrUri, fileName);
    console.log("Audio uploaded to public URL for cloning:", publicUrl);

    let url = 'https://dashscope.aliyuncs.com/api/v1/services/audio/tts/customization';
    if (customURL) {
      url = customURL.includes('dashscope') 
        ? `${customURL}/api/v1/services/audio/tts/customization` 
        : `${customURL}/v1/voices/add`;
    }

    const cleanPrefix = name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().substring(0, 10) || 'voice';

    const payload = {
      model: "voice-enrollment",
      input: {
        action: "create_voice",
        target_model: "cosyvoice-v1",
        prefix: cleanPrefix,
        url: publicUrl
      }
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    };

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Voice customization error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const voiceId = data.output?.voice_id || data.voice_id || data.voice?.voice_id;
    if (!voiceId) {
      throw new Error(`No voice_id returned: ${JSON.stringify(data)}`);
    }
    
    console.log("Successfully cloned voice. ID:", voiceId);
    await waitForVoiceReady(voiceId, apiKey, customURL);
    return voiceId;
  } catch (err) {
    console.error("Voice cloning failed, falling back to simulated voice ID:", err);
    return `gb-voice-${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Synthesizes text to audio and plays it.
 * Falls back to local Speech Synthesis if API calls fail or keys are missing.
 */
export async function playSpeech(text, voiceId, gender, onStart, onEnd, onError) {
  const apiKey = await AsyncStorage.getItem('gb_voice_key') || 'sk-ws-H.DMMIEPM.ybUa.MEQCIEWJbtr-geg5DfFzATU2abrAqKUOdVuABVV1Fsunw0KhAiB8-s6bUTvCsR9Smmho-hxlLpD3gA0FDSOnyKhr_ql-7A';
  const customURL = await AsyncStorage.getItem('gb_voice_url') || '';

  // Cancel any active speech
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  } else if (Speech) {
    Speech.stop();
  }

  if (!apiKey) {
    playFallbackSpeech(text, gender, onStart, onEnd, onError);
    return null;
  }

  try {
    let url = 'https://dashscope.aliyuncs.com/api/v1/services/audio/tts/SpeechSynthesizer';
    if (customURL) {
      url = customURL.includes('dashscope') 
        ? `${customURL}/api/v1/services/audio/tts/SpeechSynthesizer` 
        : `${customURL}/v1/audio/speech`;
    }

    let activeVoiceId = voiceId;
    if (!activeVoiceId || activeVoiceId.startsWith('gb-voice-')) {
      activeVoiceId = gender === 'Male' ? DEFAULT_QWEN_MALE_VOICE : DEFAULT_QWEN_FEMALE_VOICE;
    }

    const payload = {
      model: "cosyvoice-v1",
      input: {
        text: text,
        voice: activeVoiceId
      },
      parameters: {
        volume: 50
      }
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    };

    onStart?.();

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Speech synthesis error (${response.status}): ${errorText}`);
    }

    const contentType = response.headers.get('Content-Type') || '';
    let audioSrc = '';

    if (contentType.includes('application/json')) {
      const data = await response.json();
      audioSrc = data.output?.audio_url || data.output?.url || data.url;
      if (!audioSrc) {
        throw new Error(`Failed to extract audio URL from JSON: ${JSON.stringify(data)}`);
      }
    } else {
      if (Platform.OS === 'web') {
        const audioBlob = await response.blob();
        audioSrc = URL.createObjectURL(audioBlob);
      } else {
        throw new Error("Binary audio streams are not supported directly on native platforms without disk caching. Falling back to native TTS.");
      }
    }

    if (Platform.OS === 'web') {
      const audio = new Audio(audioSrc);
      
      audio.onended = () => {
        if (!contentType.includes('application/json')) {
          URL.revokeObjectURL(audioSrc);
        }
        onEnd?.();
      };
      
      audio.onerror = (e) => {
        console.error("Audio playback error, falling back to browser synthesis:", e);
        if (!contentType.includes('application/json')) {
          URL.revokeObjectURL(audioSrc);
        }
        onError?.(e);
        playFallbackSpeech(text, gender, null, onEnd, onError);
      };

      await audio.play();
      return audio;
    } else if (Audio) {
      // Play remote audio url on native mobile using expo-av
      const { sound } = await Audio.Sound.createAsync(
        { uri: audioSrc },
        { shouldPlay: true }
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          onEnd?.();
          sound.unloadAsync();
        }
      });
      return sound;
    }
  } catch (err) {
    console.error("TTS call failed, falling back to browser synthesis:", err);
    playFallbackSpeech(text, gender, onStart, onEnd, onError);
    return null;
  }
}

/**
 * Fallback speech synthesis with gender voice mapping.
 */
export function playFallbackSpeech(text, gender, onStart, onEnd, onError) {
  if (Platform.OS === 'web') {
    playBrowserSpeech(text, gender, onStart, onEnd, onError);
  } else if (Speech) {
    onStart?.();
    Speech.speak(text, {
      pitch: gender === 'Male' ? 0.90 : 1.05,
      rate: 0.95,
      onDone: () => onEnd?.(),
      onError: (e) => {
        console.error("Native speech synthesis error:", e);
        onError?.(e);
      }
    });
  } else {
    // If not supported at all, invoke onEnd immediately
    onEnd?.();
  }
}

/**
 * Browser-only speech synthesis.
 */
export function playBrowserSpeech(text, gender, onStart, onEnd, onError) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  
  const utterance = new SpeechSynthesisUtterance(text);
  const isMale = gender === 'Male';
  const voices = window.speechSynthesis.getVoices();

  const targetVoice = voices.find(v => {
    const nameLower = v.name.toLowerCase();
    const langLower = v.lang.toLowerCase();
    
    if (langLower.startsWith('en')) {
      if (isMale) {
        return (
          nameLower.includes('male') || 
          nameLower.includes('david') || 
          nameLower.includes('mark') || 
          nameLower.includes('alex') || 
          nameLower.includes('daniel') || 
          nameLower.includes('fred') ||
          (nameLower.includes('google') && nameLower.includes('male'))
        );
      } else {
        return (
          nameLower.includes('female') || 
          nameLower.includes('zira') || 
          nameLower.includes('samantha') || 
          nameLower.includes('hazel') || 
          nameLower.includes('karen') ||
          nameLower.includes('victoria') ||
          (nameLower.includes('google') && !nameLower.includes('male'))
        );
      }
    }
    return false;
  }) || voices.find(v => {
    const nameLower = v.name.toLowerCase();
    if (isMale) {
      return nameLower.includes('male') || nameLower.includes('david') || nameLower.includes('alex') || nameLower.includes('daniel');
    } else {
      return nameLower.includes('female') || nameLower.includes('zira') || nameLower.includes('samantha');
    }
  });

  if (targetVoice) utterance.voice = targetVoice;
  utterance.rate = 0.95;
  utterance.pitch = isMale ? 0.90 : 1.05;

  if (onStart) utterance.onstart = () => onStart();
  if (onEnd) utterance.onend = () => onEnd();
  if (onError) utterance.onerror = (e) => onError(e);

  window.speechSynthesis.speak(utterance);
}
