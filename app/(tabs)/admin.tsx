import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { TodoList } from '../../src/components/TodoList';
import { Chips, colors, ErrorView, formatDate } from '../../src/components/ui';
import { adminListUsers } from '../../src/lib/api';
import { useAuth } from '../../src/lib/auth';

export default function Admin() {
  const { role } = useAuth();
  const [mode, setMode] = useState<'Todos' | 'Users'>('Todos');
  const [userId, setUserId] = useState<string | undefined>();
  const users = useQuery({ queryKey: ['admin-users'], queryFn: adminListUsers, enabled: role === 'SUPER_ADMIN' });
  if (role !== 'SUPER_ADMIN') return <Redirect href="/" />;

  const header = (
    <View>
      <Chips options={['Todos', 'Users'] as const} value={mode} onChange={setMode} />
      {userId && <Pressable onPress={() => setUserId(undefined)}><Text style={{ color: colors.primary, marginBottom: 12 }}>Filtering by {users.data?.find((u) => u.id === userId)?.email} — tap to clear</Text></Pressable>}
    </View>
  );
  if (mode === 'Todos') return <TodoList all extra={{ userId }} header={header} />;
  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: colors.bg }}>
      {header}
      {users.isError ? <ErrorView message={(users.error as Error).message} onRetry={() => users.refetch()} /> : (users.data ?? []).map((u) => (
        <Pressable key={u.id} onPress={() => { setUserId(u.id); setMode('Todos'); }}
          style={{ backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ fontWeight: '600', fontSize: 16 }}>{u.email}</Text>
          <Text style={{ color: colors.sub, marginTop: 4 }}>{u.role} · {u.todo_count} todos · joined {formatDate(u.created_at)}</Text>
        </Pressable>
      ))}
    </View>
  );
}
