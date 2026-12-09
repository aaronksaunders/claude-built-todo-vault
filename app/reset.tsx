import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Button, colors, Input, Loading, notify } from '../src/components/ui';
import { supabase } from '../src/lib/supabase';

/** Opened from the password-reset email (PKCE): exchanges the one-time code for a session, then sets a new password. */
export default function ResetPassword() {
  const router = useRouter();
  const url = Linking.useURL();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!url) return;
    const code = Linking.parse(url).queryParams?.code;
    if (typeof code !== 'string') { setError('This reset link is invalid or has expired. Request a new one.'); return; }
    supabase.auth.exchangeCodeForSession(code).then(({ error: e }) => {
      if (e) setError('This reset link is invalid or has expired. Request a new one.'); else setReady(true);
    });
  }, [url]);

  const save = async () => {
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setBusy(true); setError('');
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) { setError('Could not update the password. Request a new reset link.'); return; }
    notify('Password updated', 'You are signed in.');
    router.replace('/');
  };

  if (!ready && !error) return <Loading />;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 30, fontWeight: '800', marginBottom: 24, color: colors.text }}>Choose a new password</Text>
        {ready && <Input testID="reset-password" placeholder="New password (min 8 chars)" secureTextEntry value={password} onChangeText={setPassword} />}
        {error ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{error}</Text> : null}
        {ready && <Button testID="reset-submit" title="Update password" onPress={save} loading={busy} />}
        {!ready && <Button title="Back to log in" variant="secondary" onPress={() => router.replace('/login')} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
