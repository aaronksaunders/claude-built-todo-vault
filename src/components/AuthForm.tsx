import { Link } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Button, colors, Input, notify } from './ui';

export function AuthForm({ title, cta, showPassword = true, onSubmit, footer }: {
  title: string; cta: string; showPassword?: boolean; footer?: ReactNode;
  onSubmit: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setError(''); setBusy(true);
    try { await onSubmit(email.trim(), password); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 30, fontWeight: '800', marginBottom: 24, color: colors.text }}>{title}</Text>
        <Input testID="auth-email" placeholder="Email" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        {showPassword && <Input testID="auth-password" placeholder="Password (min 8 chars)" secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} onSubmitEditing={go} />}
        {error ? <Text style={{ color: colors.danger, marginBottom: 12 }}>{error}</Text> : null}
        <Button testID="auth-submit" title={cta} onPress={go} loading={busy} />
        <View style={{ marginTop: 20, gap: 10, alignItems: 'center' }}>{footer}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
export const AuthLink = ({ href, children }: { href: '/login' | '/signup' | '/forgot'; children: string }) => (
  <Link href={href} style={{ color: colors.primary, fontWeight: '600' }}>{children}</Link>
);
export { notify };
