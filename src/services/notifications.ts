import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { TrackingInfo, TrackingEvent } from '../types';
import { getStatusLabel } from './tracking';
import { AndroidImportance } from 'expo-notifications';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  let token = null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Permissão de notificação negada');
    return null;
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'frete-app',
    });
    token = tokenData.data;
    console.log('Push token:', token);
  } catch (error) {
    console.error('Erro ao obter token de push:', error);
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('tracking-updates', {
      name: 'Atualizações de Rastreamento',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#007AFF',
    });
  }

  return token;
}

export async function sendLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data || {},
      sound: 'default',
    },
    trigger: null, // Immediate
  });
}

export async function scheduleTrackingNotification(
  trackingInfo: TrackingInfo,
  newEvent: TrackingEvent
): Promise<void> {
  const statusLabel = getStatusLabel(newEvent.status);

  await sendLocalNotification(
    `Atualização: ${trackingInfo.code}`,
    `${statusLabel} - ${newEvent.description} (${newEvent.location})`,
    {
      trackingCode: trackingInfo.code,
      eventStatus: newEvent.status,
      type: 'tracking_update',
    }
  );
}

export async function scheduleDeliveryReminder(
  trackingInfo: TrackingInfo
): Promise<void> {
  if (!trackingInfo.estimatedDelivery) return;

  const deliveryDate = new Date(trackingInfo.estimatedDelivery);
  const reminderDate = new Date(deliveryDate);
  reminderDate.setDate(reminderDate.getDate() - 1); // 1 day before
  reminderDate.setHours(9, 0, 0, 0); // 9 AM

  const now = new Date();
  if (reminderDate <= now) return; // Already passed

  const secondsUntilReminder = Math.floor((reminderDate.getTime() - now.getTime()) / 1000);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Entrega prevista para amanhã',
      body: `Sua encomenda ${trackingInfo.code} (${trackingInfo.service}) tem previsão de entrega para ${trackingInfo.estimatedDelivery}`,
      data: {
        trackingCode: trackingInfo.code,
        type: 'delivery_reminder',
      },
      sound: 'default',
    },
    trigger: {
      seconds: secondsUntilReminder,
      repeats: false,
    } as Notifications.TimeIntervalTriggerInput,
  });
}

export function addNotificationListener(
  onNotification: (notification: Notifications.Notification) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationReceivedListener(onNotification);
}

export function addNotificationResponseListener(
  onResponse: (response: Notifications.NotificationResponse) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(onResponse);
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function getBadgeCount(): Promise<number> {
  return Notifications.getBadgeCountAsync();
}

export async function setBadgeCount(count: number): Promise<void> {
  await Notifications.setBadgeCountAsync(count);
}
