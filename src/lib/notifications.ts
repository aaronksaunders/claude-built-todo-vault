import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Best-effort local reminder 24h before due date. Never throws. */
export async function scheduleDueReminder(todoId: string, title: string, dueISO: string | null) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(todoId).catch(() => {});
    if (!dueISO) return;
    const when = new Date(new Date(dueISO).getTime() - 24 * 3600 * 1000);
    if (when.getTime() <= Date.now()) return;
    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return;
    await Notifications.scheduleNotificationAsync({
      identifier: todoId,
      content: { title: 'Due tomorrow', body: title },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
    });
  } catch { /* notifications are a nice-to-have */ }
}
export async function cancelDueReminder(todoId: string) {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(todoId).catch(() => {});
}
