import { AuthForm, AuthLink } from '../../src/components/AuthForm';
import { supabase } from '../../src/lib/supabase';
import { validateEmailPassword } from '../../src/lib/validation';

export default function Login() {
  return (
    <AuthForm title="Welcome back" cta="Log in"
      onSubmit={async (email, password) => {
        const v = validateEmailPassword(email, password); if (v) throw new Error(v);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error('Incorrect email or password.');
      }}
      footer={<><AuthLink href="/forgot">Forgot password?</AuthLink><AuthLink href="/signup">Create an account</AuthLink></>} />
  );
}
