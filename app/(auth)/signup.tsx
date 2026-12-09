import { AuthForm, AuthLink, notify } from '../../src/components/AuthForm';
import { supabase } from '../../src/lib/supabase';
import { validateEmailPassword } from '../../src/lib/validation';

export default function Signup() {
  return (
    <AuthForm title="Create account" cta="Sign up"
      onSubmit={async (email, password) => {
        const v = validateEmailPassword(email, password); if (v) throw new Error(v);
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw new Error('Could not create the account. Check your details and try again.');
        if (!data.session) notify('Check your email', 'Confirm your address, then log in.');
      }}
      footer={<AuthLink href="/login">Already have an account? Log in</AuthLink>} />
  );
}
