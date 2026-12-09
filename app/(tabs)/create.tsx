import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { DateField } from '../../src/components/DateField';
import { Button, Chips, colors, Input, notify } from '../../src/components/ui';
import { createTodo } from '../../src/lib/api';
import { scheduleDueReminder } from '../../src/lib/notifications';
import { STATUS_LABELS, type Status } from '../../src/lib/types';

export default function Create() {
  const router = useRouter();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<Status>('OPEN');
  const [due, setDue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const todo = await createTodo({ title, description, status, due_date: due });
      scheduleDueReminder(todo.id, todo.title, todo.due_date);
      await qc.invalidateQueries({ queryKey: ['todos'] });
      setTitle(''); setDescription(''); setStatus('OPEN'); setDue(null);
      router.push({ pathname: '/todo/[id]', params: { id: todo.id } });
    } catch (e) { notify('Could not create todo', (e as Error).message); } finally { setBusy(false); }
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ backgroundColor: colors.bg }} keyboardShouldPersistTaps="handled">
      <Input testID="create-title" placeholder="Title *" value={title} onChangeText={setTitle} maxLength={200} />
      <Input testID="create-description" placeholder="Description" value={description} onChangeText={setDescription} multiline />
      <Chips options={['OPEN', 'IN_PROGRESS', 'DONE'] as Status[]} value={status} onChange={setStatus} labels={STATUS_LABELS} />
      <DateField value={due} onChange={setDue} />
      <Button testID="create-submit" title="Create todo" onPress={submit} loading={busy} />
    </ScrollView>
  );
}
