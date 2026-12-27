import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet } from 'react-native';
import { speech } from '@/state/speech';
import { color } from '@/theme';
import { Copy, RoundButton } from './base';

export function VoiceSearch({ onQuery, onFinal }: { onQuery(text: string): void; onFinal(text: string): void }) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const focused = useRef(false);
  const active = useRef(false);
  const pending = useRef(false);
  const generation = useRef(0);
  const latest = useRef('');
  const callbacks = useRef({ onQuery, onFinal });
  useEffect(() => { callbacks.current = { onQuery, onFinal }; }, [onQuery, onFinal]);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    setListening(false);
    setMessage('');
    const result = speech?.addListener('result', event => {
      if (!active.current) return;
      const text = event.results[0]?.transcript.trim().slice(0, 280);
      if (!text) return;
      latest.current = text;
      callbacks.current.onQuery(text);
      if (event.isFinal) callbacks.current.onFinal(text);
    });
    const end = speech?.addListener('end', () => {
      if (!active.current) return;
      active.current = false;
      setListening(false);
      if (latest.current) callbacks.current.onFinal(latest.current);
    });
    const error = speech?.addListener('error', event => {
      if (!active.current || event.error === 'aborted') return;
      active.current = false;
      setListening(false);
      setMessage(event.error === 'no-speech' ? 'No speech detected. Try again or type your search.' : 'Voice search could not hear you. Check microphone access or type your search.');
    });
    return () => {
      focused.current = false;
      generation.current += 1;
      pending.current = false;
      if (active.current) speech?.abort();
      active.current = false;
      result?.remove();
      end?.remove();
      error?.remove();
    };
  }, []));

  async function toggle() {
    if (active.current) { speech?.stop(); return; }
    if (pending.current) return;
    if (!speech?.isRecognitionAvailable()) {
      setMessage('Voice search needs a compatible browser or the Roam development build. You can still type your search.');
      return;
    }
    pending.current = true;
    const attempt = ++generation.current;
    setMessage('');
    try {
      const permission = await speech.requestPermissionsAsync();
      if (!focused.current || generation.current !== attempt) return;
      if (!permission.granted) { setMessage('Allow microphone access to speak your search, or type it below.'); return; }
      Keyboard.dismiss();
      latest.current = '';
      active.current = true;
      setListening(true);
      speech.start({ lang: Intl.DateTimeFormat().resolvedOptions().locale, interimResults: true });
    } catch {
      if (!focused.current || generation.current !== attempt) return;
      active.current = false;
      setListening(false);
      setMessage('Voice search could not start. You can still type your search.');
    } finally {
      if (generation.current === attempt) pending.current = false;
    }
  }

  return <>
    <RoundButton icon={listening ? 'stop' : 'mic-outline'} label={listening ? 'Stop listening' : 'Speak your search'}
      tint={listening ? color.purple : color.ink} selected={listening} onPress={() => void toggle()} />
    {(listening || message) && <Copy kind="caption" style={styles.status} accessibilityLiveRegion="polite">{listening ? 'Listening…' : message}</Copy>}
  </>;
}

const styles = StyleSheet.create({ status: { width: '100%' } });
