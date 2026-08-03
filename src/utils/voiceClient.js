import { supabase } from './supabaseClient';

const DEFAULT_QWEN_MALE_VOICE = "longwan";
const DEFAULT_QWEN_FEMALE_VOICE = "longanyang";

/**
 * Uploads audio to Supabase storage or tmpfiles.org as fallback to get a public URL.
 */
async function getPublicAudioUrl(audioBase64, fileName) {
  const fileExt = fileName ? fileName.split('.').pop() : 'mp3';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
  
  // Convert base64 to Blob
  const byteCharacters = atob(audioBase64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: `audio/${fileExt}` });

  // Try Supabase Storage first
  try {
    const { data, error } = await supabase.storage
      .from('voices')
      .upload(uniqueName, blob, {
        contentType: `audio/${fileExt}`,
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

  // Fallback to tmpfiles.org
  const formData = new FormData();
  formData.append('file', blob, uniqueName);

  const response = await fetch('https://tmpfiles.org/api/v1/upload', {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    throw new Error(`Public audio upload failed: ${response.statusText}`);
  }

  const resData = await response.json();
  const previewUrl = resData.data?.url;
  if (!previewUrl) {
    throw new Error('No URL returned from temp upload');
  }

  // Convert preview URL to direct download URL
  return previewUrl.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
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
export async function cloneVoice(name, audioBase64, fileName) {
  const apiKey = localStorage.getItem('gb_voice_key') || 'sk-ws-H.DMMIEPM.ybUa.MEQCIEWJbtr-geg5DfFzATU2abrAqKUOdVuABVV1Fsunw0KhAiB8-s6bUTvCsR9Smmho-hxlLpD3gA0FDSOnyKhr_ql-7A';
  const customURL = localStorage.getItem('gb_voice_url') || '';

  if (!audioBase64) {
    return `gb-voice-${Math.random().toString(36).substr(2, 9)}`;
  }

  try {
    const publicUrl = await getPublicAudioUrl(audioBase64, fileName);
    console.log("Audio uploaded to public URL for cloning:", publicUrl);

    // Default Aliyun Customization Endpoint
    let url = 'https://dashscope.aliyuncs.com/api/v1/services/audio/tts/customization';
    if (customURL) {
      url = customURL.includes('dashscope') 
        ? `${customURL}/api/v1/services/audio/tts/customization` 
        : `${customURL}/v1/voices/add`;
    }

    // Sanitize prefix: Aliyun prefix must contain only English letters and numbers, length <= 10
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
    
    // Wait for the voice to become ready
    await waitForVoiceReady(voiceId, apiKey, customURL);

    return voiceId;
  } catch (err) {
    console.error("Voice cloning failed, falling back to simulated voice ID:", err);
    return `gb-voice-${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * Synthesizes text to audio and plays it.
 * Falls back to browser Web Speech Synthesis if API calls fail or keys are missing.
 */
export async function playSpeech(text, voiceId, gender, onStart, onEnd, onError) {
  const apiKey = localStorage.getItem('gb_voice_key') || 'sk-ws-H.DMMIEPM.ybUa.MEQCIEWJbtr-geg5DfFzATU2abrAqKUOdVuABVV1Fsunw0KhAiB8-s6bUTvCsR9Smmho-hxlLpD3gA0FDSOnyKhr_ql-7A';
  const customURL = localStorage.getItem('gb_voice_url') || '';

  // Cancel browser synthesis
  window.speechSynthesis.cancel();

  if (!apiKey) {
    playBrowserSpeech(text, gender, onStart, onEnd, onError);
    return null;
  }

  try {
    let url = 'https://dashscope.aliyuncs.com/api/v1/services/audio/tts/SpeechSynthesizer';
    if (customURL) {
      url = customURL.includes('dashscope') 
        ? `${customURL}/api/v1/services/audio/tts/SpeechSynthesizer` 
        : `${customURL}/v1/audio/speech`;
    }

    // Map simulated voice_ids or empty voice_ids to defaults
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
      // Binary response
      const audioBlob = await response.blob();
      audioSrc = URL.createObjectURL(audioBlob);
    }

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
      playBrowserSpeech(text, gender, null, onEnd, onError);
    };

    await audio.play();
    return audio;
  } catch (err) {
    console.error("TTS call failed, falling back to browser synthesis:", err);
    playBrowserSpeech(text, gender, onStart, onEnd, onError);
    return null;
  }
}

/**
 * Fallback browser-based text-to-speech synthesis with correct gender voice matching.
 */
export function playBrowserSpeech(text, gender, onStart, onEnd, onError) {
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
