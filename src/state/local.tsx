import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

const key = 'roam:local:v1';
type LocalState = { onboardingComplete: boolean; saved: string[] };
type LocalContext = LocalState & { ready: boolean; finishOnboarding(): void; toggleSaved(id: string): void };
const defaultState: LocalState = { onboardingComplete: false, saved: [] };
const Context = createContext<LocalContext | null>(null);

export function LocalProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState(defaultState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const stored = await AsyncStorage.getItem(key);
        if (!stored || !active) return;
        const value: Partial<LocalState> = JSON.parse(stored);
        setState({
          onboardingComplete: value.onboardingComplete === true,
          saved: Array.isArray(value.saved) ? value.saved.filter((id) => typeof id === 'string') : [],
        });
      } catch {
        // The sample catalog remains available if local storage fails.
      } finally {
        if (active) setReady(true);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (ready) void AsyncStorage.setItem(key, JSON.stringify(state)).catch(() => undefined);
  }, [ready, state]);

  function finishOnboarding() {
    setState((previous) => ({ ...previous, onboardingComplete: true }));
  }

  function toggleSaved(id: string) {
    setState((previous) => ({
      ...previous,
      saved: previous.saved.includes(id) ? previous.saved.filter((item) => item !== id) : [...previous.saved, id],
    }));
  }

  return <Context.Provider value={{ ...state, ready, finishOnboarding, toggleSaved }}>{children}</Context.Provider>;
}

export function useLocal() {
  const state = useContext(Context);
  if (!state) throw new Error('LocalProvider is missing');
  return state;
}
