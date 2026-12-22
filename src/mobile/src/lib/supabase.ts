// LEX-33: one shared Supabase client for the whole app.
// Other features (lessons, dictionary, AI notes) import `supabase` from here.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase keys are missing. Copy .env.example to .env, fill in the values and restart with "npx expo start --clear".',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage, // keeps the login after the app is closed (session persists after restart)
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // there are no login links in a mobile app
    lock: processLock,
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
