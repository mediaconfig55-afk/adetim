import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { Cycle, Settings } from '../types/cycle';
import * as CycleEngine from './CycleEngine';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export class NotificationService {
  /**
   * Request push notification permissions
   */
  static async requestPermissionsAsync(): Promise<boolean> {
    if (!Device.isDevice) {
      console.log('Must use physical device for Push Notifications');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      return false;
    }

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    return true;
  }

  /**
   * Schedule all necessary cycle notifications
   */
  static async scheduleCycleNotifications(cycles: Cycle[], settings: Settings) {
    try {
      // 1. Clear existing scheduled notifications to avoid duplicates
      await Notifications.cancelAllScheduledNotificationsAsync();

      if (!settings || !settings.notificationsEnabled || !cycles || cycles.length === 0) {
        return;
      }

      const latestCycle = cycles[cycles.length - 1];
      if (!latestCycle || !latestCycle.startDate) return;

      const lastPeriodStart = latestCycle.startDate;
      const avgCycleLength = CycleEngine.calculateAverageCycleLength(cycles) || 28;

      const predictions = {
        nextPeriodStart: CycleEngine.predictNextPeriod(lastPeriodStart, avgCycleLength),
      };

      if (!predictions.nextPeriodStart) return;

      const nextPeriodDate = new Date(predictions.nextPeriodStart);
      const ovulationDateStr = CycleEngine.predictOvulation(predictions.nextPeriodStart, settings.lutealPhaseLength || 14);
      const fertileWindow = CycleEngine.getFertileWindow(ovulationDateStr);

      // Parse reminder time (HH:mm)
      const timeStr = settings.reminderTime || '09:00';
      const [hours, minutes] = timeStr.split(':').map(Number);

      if (isNaN(hours) || isNaN(minutes)) return;

      const now = new Date();

      // 1. Period Expected Reminder (1 day before)
      const periodReminderStart = new Date(nextPeriodDate);
      periodReminderStart.setDate(periodReminderStart.getDate() - 1);
      periodReminderStart.setHours(hours, minutes, 0, 0);

      if (periodReminderStart > now) {
        await this.scheduleNotification(
          'period_soon',
          'Adetiniz Yaklaşıyor 🌸',
          'Tahminlerimize göre adet gününüz yarın başlayabilir.',
          periodReminderStart
        );
      }

      // 2. Fertile Window Expected Reminder (1 day before)
      if (fertileWindow && fertileWindow.start) {
        const fertileStartDate = new Date(fertileWindow.start);
        const fertileReminderStart = new Date(fertileStartDate);
        fertileReminderStart.setDate(fertileReminderStart.getDate() - 1);
        fertileReminderStart.setHours(hours, minutes, 0, 0);

        if (fertileReminderStart > now && settings.goalType !== 'birth_control') {
          await this.scheduleNotification(
            'fertile_soon',
            'Doğurganlık Penceresi 🌟',
            'Doğurganlık pencereniz yarın başlıyor. Hamilelik planlıyorsanız bu günleri değerlendirin.',
            fertileReminderStart
          );
        }
      }

      // 3. Period Late Reminder (2 days after predicted start)
      const lateReminderDate = new Date(nextPeriodDate);
      lateReminderDate.setDate(lateReminderDate.getDate() + 2);
      lateReminderDate.setHours(hours, minutes, 0, 0);

      // If there is no active period yet
      const isCurrentCycleActive = latestCycle.endDate ? false : true;
      
      if (lateReminderDate > now && !isCurrentCycleActive) {
         await this.scheduleNotification(
           'period_late',
           'Gecikme Olabilir mi? 🗓️',
           'Adet gününüz 2 gün gecikmiş görünüyor. Lütfen durumu kaydedin.',
           lateReminderDate
         );
      }
    } catch (e) {
      console.warn('Failed to schedule cycle notifications:', e);
    }
  }

  /**
   * Helper to schedule an individual notification
   */
  private static async scheduleNotification(
    id: string,
    title: string,
    body: string,
    triggerDate: Date
  ) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: { id, date: triggerDate.toISOString() },
          sound: true,
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
        },
      });
    } catch (e) {
      console.warn('Failed to schedule notification:', e);
    }
  }
}
