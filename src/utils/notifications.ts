import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const DAILY_NOTIFICATIONS = [
  {
    id: 101,
    hour: 9,
    minute: 0,
    title: '☀️ Morning Daily Challenge Ready!',
    body: 'Today’s 8×8 Chroma Flow puzzle is live. Keep your streak going!',
  },
  {
    id: 102,
    hour: 14,
    minute: 30,
    title: '🧩 Quick Brain Break?',
    body: 'Connect a few colorful flows and claim your next Gold Crown!',
  },
  {
    id: 103,
    hour: 20,
    minute: 0,
    title: '🔥 Don’t Lose Your Streak!',
    body: 'Finish today’s Daily Challenge before midnight to earn a bonus Hint.',
  },
];

/**
 * Schedules 3 daily inexact repeating local notifications (09:00, 14:30, 20:00).
 * Uses `repeats: true` without `allowWhileIdle` / exact alarm flags so Android 12+
 * never requires SCHEDULE_EXACT_ALARM or throws SecurityException.
 */
export async function syncDailyNotifications(enabled: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await LocalNotifications.cancel({
      notifications: DAILY_NOTIFICATIONS.map((n) => ({ id: n.id })),
    });

    if (!enabled) return;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return;
    }

    await LocalNotifications.schedule({
      notifications: DAILY_NOTIFICATIONS.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        smallIcon: 'ic_stat_chromaflow',
        largeIcon: 'notif_logo',
        schedule: {
          on: { hour: n.hour, minute: n.minute },
          repeats: true,
          allowWhileIdle: false,
        },
      })),
    });
  } catch {
    // Fail safely on unsupported devices
  }
}
