import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { STATUS_COLORS, STATUS_LABELS, type Status } from '../lib/types';

export const colors = { bg: '#f5f6fa', card: '#fff', text: '#1c1c1e', sub: '#6b7280', primary: '#4f46e5', danger: '#dc2626', border: '#e5e7eb' };

export function Button({ title, onPress, variant = 'primary', loading, disabled, testID }: {
  title: string; testID?: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger'; loading?: boolean; disabled?: boolean;
}) {
  const bg = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.danger : '#e0e7ff';
  const fg = variant === 'secondary' ? colors.primary : '#fff';
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled || loading ? 0.5 : pressed ? 0.8 : 1 }]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor="#9ca3af" {...props} style={[s.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, props.style]} />;
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <View style={[s.badge, { backgroundColor: STATUS_COLORS[status] + '22' }]}>
      <Text style={{ color: STATUS_COLORS[status], fontWeight: '600', fontSize: 12 }}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange, labels }: { options: T[]; value: T; onChange: (v: T) => void; labels?: Record<string, string> }) {
  return (
    <View style={s.chips}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={[s.chip, value === o && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
          <Text style={{ color: value === o ? '#fff' : colors.text, fontSize: 13 }}>{labels?.[o] ?? o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Loading() { return <View style={s.center}><ActivityIndicator size="large" color={colors.primary} /></View>; }
export function Empty({ text }: { text: string }) { return <View style={s.center}><Text style={{ color: colors.sub, textAlign: 'center' }}>{text}</Text></View>; }
export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <View style={s.center}><Text style={{ color: colors.danger, marginBottom: 12, textAlign: 'center' }}>{message}</Text>{onRetry && <Button title="Retry" onPress={onRetry} variant="secondary" />}</View>;
}

/** Cross-platform confirm (Alert.alert has no buttons on web). */
export function confirm(title: string, message: string, onOk: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n${message}`)) onOk(); return; }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onOk }]);
}
export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') window.alert(message ? `${title}\n${message}` : title); else Alert.alert(title, message);
}

export const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '');

const s = StyleSheet.create({
  btn: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center' },
  btnText: { fontWeight: '700', fontSize: 16 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, fontSize: 16, color: colors.text, marginBottom: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
