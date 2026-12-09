import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { Button, formatDate } from './ui';

export function DateField({ value, onChange }: { value: string | null; onChange: (iso: string | null) => void }) {
  const [show, setShow] = useState(false);
  return (
    <View style={{ marginBottom: 12, gap: 8 }}>
      <Button variant="secondary" title={value ? `Due: ${formatDate(value)}` : 'Set due date'} onPress={() => setShow(true)} />
      {value ? <Button variant="secondary" title="Clear due date" onPress={() => onChange(null)} /> : null}
      {show && (
        <DateTimePicker value={value ? new Date(value) : new Date()} mode="date" display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(e, d) => { if (Platform.OS !== 'ios') setShow(false); if (e.type === 'set' && d) { d.setHours(12, 0, 0, 0); onChange(d.toISOString()); } if (Platform.OS === 'ios' && e.type === 'dismissed') setShow(false); }} />
      )}
    </View>
  );
}
