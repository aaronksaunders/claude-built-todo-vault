import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Todo } from '../lib/types';
import { colors, formatDate, StatusBadge } from './ui';

export function TodoCard({ todo, showOwner }: { todo: Todo; showOwner?: boolean }) {
  const overdue = todo.due_date && todo.status !== 'DONE' && new Date(todo.due_date) < new Date();
  return (
    <Link href={{ pathname: '/todo/[id]', params: { id: todo.id } }} asChild>
      <Pressable style={s.card} accessibilityRole="button">
        <View style={s.row}>
          <Text style={[s.title, todo.status === 'DONE' && { textDecorationLine: 'line-through', color: colors.sub }]} numberOfLines={2}>{todo.title}</Text>
          <StatusBadge status={todo.status} />
        </View>
        {showOwner && todo.profiles?.email ? <Text style={s.sub}>{todo.profiles.email}</Text> : null}
        {todo.due_date ? <Text style={[s.sub, overdue && { color: colors.danger }]}>Due {formatDate(todo.due_date)}{overdue ? ' · overdue' : ''}</Text> : null}
      </Pressable>
    </Link>
  );
}
const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  sub: { color: colors.sub, marginTop: 4, fontSize: 13 },
});
