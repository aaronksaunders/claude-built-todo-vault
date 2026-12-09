import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { authStorage } from './secureStorage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const isConfigured = !!url && !!anon && !url.includes('YOUR-PROJECT');

export const supabase = createClient(url ?? 'http://localhost', anon ?? 'missing', {
  auth: { storage: authStorage, flowType: 'pkce', autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});
