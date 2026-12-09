import { useQueryClient } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { Button, colors } from '../../src/components/ui';
import { useAuth } from '../../src/lib/auth';
import { supabase } from '../../src/lib/supabase';

export default function Profile() {
  const { session, role } = useAuth();
  const qc = useQueryClient();
  return (
    <View style={{ flex: 1, padding: 24, backgroundColor: colors.bg, gap: 12 }}>
      <Text testID="profile-email" style={{ fontSize: 20, fontWeight: '700', color: colors.text }}>{session?.user.email}</Text>
      <Text style={{ color: colors.sub }}>Role: {role}</Text>
      <Button testID="logout" title="Log out" variant="danger" onPress={async () => { await supabase.auth.signOut(); qc.clear(); }} />
    </View>
  );
}
