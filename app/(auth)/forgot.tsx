import * as Linking from 'expo-linking';
import { AuthForm, AuthLink, notify } from '../../src/components/AuthForm';
import { supabase } from '../../src/lib/supabase';

export default function Forgot() {
  return (
    <AuthForm title="Reset password" cta="Send reset email" showPassword={false}
      onSubmit={async (email) => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address');
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: Linking.createURL('/login') });
        if (error) throw new Error(error.message);
        notify('Email sent', 'If an account exists, a reset link is on its way.');
      }}
      footer={<AuthLink href="/login">Back to log in</AuthLink>} />
  );
}
