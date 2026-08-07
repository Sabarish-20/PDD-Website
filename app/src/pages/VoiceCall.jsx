import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, Image, ActivityIndicator, Animated, Platform } from 'react-native';
import { generateAIResponse } from '../utils/geminiClient';
import { playSpeech } from '../utils/voiceClient';
import { PhoneOff, Mic, Send, User, Sparkles } from 'lucide-react-native';
import { useTheme } from '../theme/theme';
import ScreenWrapper from '../components/ScreenWrapper';

export default function VoiceCall({ profile, memories, setActiveTab }) {
  const { colors, typography, spacing } = useTheme();
  
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking'
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSupported, setIsSupported] = useState(Platform.OS === 'web');
  const [typeInput, setTypeInput] = useState('');

  const recognitionRef = useRef(null);
  const activeSoundRef = useRef(null);
  
  // Animation for the pulsing orb
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Pulse animation loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.25,
          duration: status === 'listening' ? 800 : status === 'thinking' ? 500 : 1500,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: status === 'listening' ? 800 : status === 'thinking' ? 500 : 1500,
          useNativeDriver: Platform.OS !== 'web',
        })
      ])
    ).start();
  }, [status]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setIsSupported(false);
        return;
      }

      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setStatus('listening');
        setTranscript('Listening... Speak now.');
        setReplyText('');
      };

      rec.onresult = (e) => {
        const resultText = e.results[0][0].transcript;
        setTranscript(`You: "${resultText}"`);
        handleVoiceInputComplete(resultText);
      };

      rec.onerror = (e) => {
        console.error("Speech recognition error:", e);
        setTranscript("Could not capture audio. Try clicking to speak again.");
        setStatus('idle');
      };

      rec.onend = () => {
        setStatus(prev => prev === 'listening' ? 'idle' : prev);
      };

      recognitionRef.current = rec;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
      }
      stopActiveAudio();
    };
  }, []);

  const stopActiveAudio = () => {
    if (activeSoundRef.current) {
      if (Platform.OS === 'web') {
        activeSoundRef.current.pause();
      } else {
        activeSoundRef.current.stopAsync();
      }
      activeSoundRef.current = null;
    }
  };

  const startListening = () => {
    stopActiveAudio();
    if (Platform.OS === 'web' && recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("SpeechRec error:", err);
      }
    }
  };

  const handleVoiceInputComplete = async (userInputText) => {
    setStatus('thinking');
    setTranscript(`You: "${userInputText}"`);

    try {
      const reply = await generateAIResponse({
        profile,
        memories,
        history: [], // short context for call
        userInput: userInputText
      });

      setReplyText(reply);
      speakReply(reply);
    } catch (err) {
      console.error("Voice response error:", err);
      setStatus('idle');
    }
  };

  const speakReply = async (text) => {
    setStatus('speaking');
    stopActiveAudio();

    const sound = await playSpeech(
      text,
      profile?.voice_id,
      profile?.gender,
      () => setStatus('speaking'),
      () => {
        setStatus('idle');
        setTranscript('Ready. Speak again.');
      },
      () => {
        setStatus('idle');
      }
    );

    if (sound) {
      activeSoundRef.current = sound;
    }
  };

  const handleEndCall = () => {
    stopActiveAudio();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {}
    }
    setActiveTab('home');
  };

  const handleTextInputSubmit = () => {
    const text = typeInput.trim();
    if (!text) return;
    setTypeInput('');
    handleVoiceInputComplete(text);
  };

  const isMale = profile?.gender === 'Male';
  const themeAccent = isMale ? '#4A90E2' : colors.accent;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isMale ? '#151C2C' : '#22151B',
      borderRadius: 24,
      padding: spacing.s5,
      paddingVertical: spacing.s8,
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: Platform.OS === 'web' ? '80vh' : 500,
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.3,
      shadowRadius: 48,
      elevation: 8,
    },
    header: {
      alignItems: 'center',
    },
    name: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.xxl,
      fontWeight: 'bold',
      color: '#ffffff',
    },
    subtext: {
      fontSize: typography.xs,
      color: 'rgba(255,255,255,0.6)',
      marginTop: 4,
    },
    orbWrapper: {
      position: 'relative',
      width: 200,
      height: 200,
      justifyContent: 'center',
      alignItems: 'center',
    },
    orbGlow: {
      position: 'absolute',
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor: status === 'listening' 
        ? colors.success 
        : status === 'thinking' 
        ? '#4A90E2' 
        : themeAccent,
      opacity: 0.3,
    },
    avatar: {
      position: 'relative',
      width: 120,
      height: 120,
      borderRadius: 60,
      borderWidth: 3,
      borderColor: 'rgba(255,255,255,0.2)',
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    transcriptBox: {
      width: '100%',
      maxWidth: 400,
      alignItems: 'center',
      minHeight: 100,
      gap: spacing.s2,
    },
    statusLabel: {
      fontSize: typography.xs,
      color: 'rgba(255,255,255,0.5)',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    transcriptText: {
      fontSize: typography.sm,
      color: 'rgba(255,255,255,0.9)',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.08)',
      textAlign: 'center',
      lineHeight: 18,
    },
    replyText: {
      fontSize: typography.sm,
      fontStyle: 'italic',
      color: themeAccent,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.05)',
      marginTop: spacing.s2,
      textAlign: 'center',
    },
    warningBox: {
      backgroundColor: 'rgba(255,255,255,0.05)',
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderRadius: 8,
      maxWidth: 400,
      marginBottom: spacing.s2,
    },
    warningText: {
      fontSize: typography.xs,
      color: 'rgba(255,255,255,0.6)',
      textAlign: 'center',
    },
    inputBox: {
      flexDirection: 'row',
      width: '100%',
      maxWidth: 360,
      gap: spacing.s2,
      backgroundColor: 'rgba(255,255,255,0.08)',
      borderRadius: 12,
      paddingHorizontal: spacing.s3,
      paddingVertical: Platform.OS === 'ios' ? 10 : 4,
      alignItems: 'center',
      marginBottom: spacing.s2,
    },
    textInput: {
      flex: 1,
      color: '#ffffff',
      fontSize: typography.sm,
    },
    controls: {
      flexDirection: 'row',
      gap: spacing.s5,
      alignItems: 'center',
    },
    endCallBtn: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: '#E85E5E',
      justifyContent: 'center',
      alignItems: 'center',
    },
    micBtn: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: themeAccent,
      justifyContent: 'center',
      alignItems: 'center',
    }
  });

  return (
    <ScreenWrapper scrollable={false} style={styles.container} contentContainerStyle={{ padding: 0 }}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.name}>{profile?.full_name || 'Loved One'}</Text>
        <Text style={styles.subtext}>Voice Interaction Call</Text>
      </View>

      {/* Siri Glowing Orb */}
      <View style={styles.orbWrapper}>
        <Animated.View 
          style={[
            styles.orbGlow, 
            { transform: [{ scale: pulseAnim }] }
          ]} 
        />
        <View style={styles.avatar}>
          {profile?.profile_photo_url ? (
            <Image source={{ uri: profile.profile_photo_url }} style={styles.avatarImage} />
          ) : (
            <User size={48} color="rgba(255,255,255,0.7)" />
          )}
        </View>
      </View>

      {/* Transcript Text */}
      <View style={styles.transcriptBox}>
        <Text style={styles.statusLabel}>Status: {status}</Text>
        
        {transcript ? (
          <Text style={styles.transcriptText}>{transcript}</Text>
        ) : null}

        {replyText && status === 'speaking' ? (
          <Text style={styles.replyText}>"{replyText}"</Text>
        ) : null}
      </View>

      {/* Text Input Fallback (for Mobile/No SpeechRec) */}
      {!isSupported ? (
        <View style={{ width: '100%', alignItems: 'center' }}>
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>Microphone input is a Web-only feature. Please use the text box below to chat!</Text>
          </View>
          <View style={styles.inputBox}>
            <TextInput 
              style={styles.textInput}
              placeholder="Say something to them..."
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={typeInput}
              onChangeText={setTypeInput}
              onSubmitEditing={handleTextInputSubmit}
            />
            <TouchableOpacity onPress={handleTextInputSubmit}>
              <Send size={16} color={themeAccent} />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Control Buttons */}
      <View style={styles.controls}>
        {/* End Call */}
        <TouchableOpacity style={styles.endCallBtn} onPress={handleEndCall}>
          <PhoneOff size={20} color="#ffffff" />
        </TouchableOpacity>

        {/* Microphone Speak */}
        {isSupported ? (
          <TouchableOpacity 
            style={[styles.micBtn, { opacity: (status === 'thinking' || status === 'speaking') ? 0.6 : 1 }]} 
            onPress={startListening}
            disabled={status === 'thinking' || status === 'speaking'}
          >
            <Mic size={28} color="#ffffff" />
          </TouchableOpacity>
        ) : null}
      </View>
    </ScreenWrapper>
  );
}
