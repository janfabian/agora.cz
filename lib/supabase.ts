import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Klíče jdou z EXPO_PUBLIC_* env (viz .env.example). Anon klíč je bezpečný na
// klientu — přístup hlídá RLS. Servisní klíč a Anthropic klíč NIKDY nejsou zde,
// jen v Edge Function secretu.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Chybí EXPO_PUBLIC_SUPABASE_URL nebo EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Zkopíruj .env.example do .env a doplň hodnoty z Supabase projektu (EU region).'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // native app, ne web redirect flow
  },
});
