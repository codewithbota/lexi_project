// LEX-33: one shared Supabase client for the whole app.
// Other features (lessons, dictionary, AI notes) import `supabase` from here.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase keys are missing. Copy .env.example to .env, fill in the values and restart with "npx expo start --clear".',
  );
}

// When the web version is prepared on the laptop (server rendering), there is no phone or browser storage.
// The session is then not read or saved there; the phone and the browser work as usual.
const isServerRendering = Platform.OS === 'web' && typeof window === 'undefined';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: isServerRendering ? undefined : AsyncStorage, // keeps the login after the app is closed
    autoRefreshToken: !isServerRendering,
    persistSession: !isServerRendering,
    detectSessionInUrl: false, // there are no login links in a mobile app
  },
});

// Refresh the login token only while the app is open on the screen.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}