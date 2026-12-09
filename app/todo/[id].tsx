import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { DateField } from '../../src/components/DateField';
import { Button, Chips, colors, confirm, ErrorView, Input, Loading, notify } from '../../src/components/ui';
import { addComment, deleteComment, deleteImage, deleteTodo, getTodo, listComments, listImages, updateTodo, uploadImage } from '../../src/lib/api';
import { useAuth } from '../../src/lib/auth';
import { cancelDueReminder, scheduleDueReminder } from '../../src/lib/notifications';
import { STATUS_LABELS, type Status, type Todo, type TodoImage } from '../../src/lib/types';

export default function TodoDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { session, role } = useAuth();
  const me = session?.user.id ?? '';
  const isAdmin = role === 'SUPER_ADMIN';

  const todoQ = useQuery({ queryKey: ['todo', id], queryFn: () => getTodo(id) });
  const imagesQ = useQuery({ queryKey: ['images', id], queryFn: () => listImages(id) });
  const commentsQ = useQuery({ queryKey: ['comments', id], queryFn: () => listComments(id) });
  const todo = todoQ.data;
  const isOwner = todo?.user_id === me;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [comment, setComment] = useState('');
  const [viewer, setViewer] = useState<TodoImage | null>(null);
  useEffect(() => { if (todo) { setTitle(todo.title); setDescription(todo.description ?? ''); } }, [todo?.id, todo?.updated_at]);

  const refreshLists = () => qc.invalidateQueries({ queryKey: ['todos'] });
  const fail = (e: unknown) => notify('Something went wrong', (e as Error).message);

  // Optimistic update for status / due date / text edits.
  const save = useMutation({
    mutationFn: (patch: Partial<Pick<Todo, 'title' | 'description' | 'status' | 'due_date'>>) => updateTodo(id, patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: ['todo', id] });
      const prev = qc.getQueryData<Todo>(['todo', id]);
      if (prev) qc.setQueryData(['todo', id], { ...prev, ...patch });
      return { prev };
    },
    onError: (e, _p, ctx) => { if (ctx?.prev) qc.setQueryData(['todo', id], ctx.prev); fail(e); },
    onSuccess: (t, patch) => { if ('due_date' in patch || 'title' in patch) scheduleDueReminder(t.id, t.title, t.due_date); },
    onSettled: () => { qc.invalidateQueries({ queryKey: ['todo', id] }); refreshLists(); },
  });

  const remove = useMutation({
    mutationFn: () => deleteTodo(id),
    onSuccess: () => { cancelDueReminder(id); refreshLists(); router.back(); },
    onError: fail,
  });

  const addImg = useMutation({
    mutationFn: async (source: 'library' | 'camera') => {
      const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) throw new Error('Permission denied');
      const res = await (source === 'camera' ? ImagePicker.launchCameraAsync({ quality: 1 }) : ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 1 }));
      if (res.canceled) return;
      for (const a of res.assets) await uploadImage(id, me, a);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['images', id] }),
    onError: fail,
  });
  const delImg = useMutation({
    mutationFn: (img: TodoImage) => deleteImage(img),
    onSuccess: () => { setViewer(null); qc.invalidateQueries({ queryKey: ['images', id] }); },
    onError: fail,
  });
  const addCmt = useMutation({
    mutationFn: () => addComment(id, comment),
    onSuccess: () => { setComment(''); qc.invalidateQueries({ queryKey: ['comments', id] }); },
    onError: fail,
  });
  const delCmt = useMutation({
    mutationFn: (cid: string) => deleteComment(cid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments', id] }),
    onError: fail,
  });

  if (todoQ.isLoading) return <Loading />;
  if (todoQ.isError || !todo) return <ErrorView message={(todoQ.error as Error)?.message ?? 'Todo not found'} onRetry={() => todoQ.refetch()} />;
  const dirty = title !== todo.title || description !== (todo.description ?? '');

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} style={{ backgroundColor: colors.bg }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: todo.title }} />
      {!isOwner && <Text style={{ color: colors.sub, marginBottom: 12 }}>Viewing as admin (read-only; you can delete).</Text>}

      <Input testID="todo-title" value={title} onChangeText={setTitle} editable={isOwner} maxLength={200} />
      <Input value={description} onChangeText={setDescription} editable={isOwner} multiline placeholder="Description" />
      {isOwner && dirty && <View style={{ marginBottom: 12 }}><Button title="Save changes" onPress={() => save.mutate({ title, description })} loading={save.isPending} /></View>}

      {isOwner ? (
        <>
          <Chips options={['OPEN', 'IN_PROGRESS', 'DONE'] as Status[]} value={todo.status} onChange={(s) => save.mutate({ status: s })} labels={STATUS_LABELS} />
          <DateField value={todo.due_date} onChange={(d) => save.mutate({ due_date: d })} />
        </>
      ) : <Text style={{ marginBottom: 12 }}>{STATUS_LABELS[todo.status]}</Text>}

      <Text style={h}>Images</Text>
      {imagesQ.isLoading ? <Loading /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {(imagesQ.data ?? []).map((img) => (
            <Pressable key={img.id} onPress={() => setViewer(img)}>
              <Image source={{ uri: img.url ?? undefined }} style={{ width: 100, height: 100, borderRadius: 10, backgroundColor: '#ddd' }} contentFit="cover" />
            </Pressable>
          ))}
          {!imagesQ.data?.length && <Text style={{ color: colors.sub }}>No images yet.</Text>}
        </View>
      )}
      {isOwner && (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
          <View style={{ flex: 1 }}><Button variant="secondary" title="Add photos" onPress={() => addImg.mutate('library')} loading={addImg.isPending} /></View>
          <View style={{ flex: 1 }}><Button variant="secondary" title="Camera" onPress={() => addImg.mutate('camera')} disabled={addImg.isPending} /></View>
        </View>
      )}

      <Text style={h}>Comments</Text>
      {commentsQ.isLoading ? <Loading /> : commentsQ.isError ? <ErrorView message={(commentsQ.error as Error).message} onRetry={() => commentsQ.refetch()} /> : (
        <View style={{ gap: 8, marginBottom: 12 }}>
          {!commentsQ.data?.length && <Text style={{ color: colors.sub }}>No comments yet.</Text>}
          {commentsQ.data?.map((c) => (
            <View key={c.id} style={{ backgroundColor: '#fff', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
              <Text style={{ fontWeight: '600' }}>{c.user_id === me ? 'You' : c.profiles?.email ?? 'User'} <Text style={{ color: colors.sub, fontWeight: '400', fontSize: 12 }}>· {new Date(c.created_at).toLocaleString()}</Text></Text>
              <Text style={{ marginTop: 4 }}>{c.body}</Text>
              {(c.user_id === me || isAdmin) && <Pressable onPress={() => confirm('Delete comment?', 'This cannot be undone.', () => delCmt.mutate(c.id))}><Text style={{ color: colors.danger, marginTop: 6 }}>Delete</Text></Pressable>}
            </View>
          ))}
        </View>
      )}
      {isOwner && (
        <View style={{ marginBottom: 24 }}>
          <Input testID="comment-input" placeholder="Add a comment…" value={comment} onChangeText={setComment} multiline maxLength={2000} />
          <Button testID="comment-post" title="Post comment" onPress={() => addCmt.mutate()} loading={addCmt.isPending} disabled={!comment.trim()} />
        </View>
      )}

      {(isOwner || isAdmin) && <Button testID="todo-delete" title="Delete todo" variant="danger" onPress={() => confirm('Delete todo?', 'This also deletes its images and comments.', () => remove.mutate())} loading={remove.isPending} />}

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <View style={{ flex: 1, backgroundColor: '#000e', justifyContent: 'center', padding: 16 }}>
          {viewer && <Image source={{ uri: viewer.url ?? undefined }} style={{ width: '100%', height: '70%' }} contentFit="contain" />}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <View style={{ flex: 1 }}><Button title="Close" variant="secondary" onPress={() => setViewer(null)} /></View>
            {(isOwner || isAdmin) && viewer && <View style={{ flex: 1 }}><Button title="Delete" variant="danger" onPress={() => confirm('Delete image?', 'This cannot be undone.', () => delImg.mutate(viewer))} /></View>}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
const h = { fontSize: 18, fontWeight: '700', marginBottom: 8, color: colors.text } as const;
