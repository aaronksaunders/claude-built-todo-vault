import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { AuthProvider, useAuth } from '../src/lib/auth';
import { isConfigured } from '../src/lib/supabase';
import { Loading } from '../src/components/ui';

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

function Gate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  if (!isConfigured) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><Text style={{ fontSize: 16 }}>Supabase isn’t configured. Copy .env.example to .env, fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart `npx expo start -c`.</Text></View>;
  if (loading) return <Loading />;
  const inAuth = segments[0] === '(auth)';
  const inReset = segments[0] === 'reset';
  if (!session && !inAuth && !inReset) return <Redirect href="/login" />;
  if (session && inAuth) return <Redirect href="/" />;
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="todo/[id]" options={{ title: 'Todo' }} />
      <Stack.Screen name="reset" options={{ title: 'Reset password' }} />
    </Stack>
  );
}

export default function Root() {
  return (
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <StatusBar style="auto" />
        <Gate />
      </AuthProvider>
    </QueryClientProvider>
  );
}
