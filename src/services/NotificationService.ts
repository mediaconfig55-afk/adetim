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
      // ✅ DÜZELTME: await eksikti, Promise artık bekleniyor
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#E8446A',
      });
    }

    return true;
  }

  /**
   * Schedule all necessary cycle notifications
   */
  static async scheduleCycleNotifications(cycles: Cycle[], settings: Settings) {
    try {
      // Mevcut planlı bildirimleri temizle
      await Notifications.cancelAllScheduledNotificationsAsync();

      if (!settings || !settings.notificationsEnabled || !cycles || cycles.length === 0) {
        return;
      }

      const latestCycle = cycles[cycles.length - 1];
      if (!latestCycle || !latestCycle.startDate) return;

      const lastPeriodStart = latestCycle.startDate;
      const avgCycleLength = CycleEngine.calculateAverageCycleLength(cycles) || 28;

      const nextPeriodStart = CycleEngine.predictNextPeriod(lastPeriodStart, avgCycleLength);
      if (!nextPeriodStart) return;

      const nextPeriodDate = new Date(nextPeriodStart);
      const ovulationDateStr = CycleEngine.predictOvulation(
        nextPeriodStart,
        settings.lutealPhaseLength || 14
      );
      const fertileWindow = CycleEngine.getFertileWindow(ovulationDateStr);

      // Hatırlatma saatini parse et (HH:mm)
      const timeStr = settings.reminderTime || '09:00';
      const [hours, minutes] = timeStr.split(':').map(Number);
      if (isNaN(hours) || isNaN(minutes)) return;

      const now = new Date();

      // 1. Adet Yaklaşıyor (1 gün önce)
      const periodReminderDate = new Date(nextPeriodDate);
      periodReminderDate.setDate(periodReminderDate.getDate() - 1);
      periodReminderDate.setHours(hours, minutes, 0, 0);

      if (periodReminderDate > now) {
        await this.scheduleNotification(
          'period_soon',
          'Adetiniz Yaklaşıyor 🌸',
          'Tahminlerimize göre adet gününüz yarın başlayabilir.',
          periodReminderDate
        );
      }

      // 2. Doğurgan Pencere (1 gün önce) — hamilelik hedefi varsa
      if (fertileWindow?.start && settings.goalType !== 'birth_control') {
        const fertileStartDate = new Date(fertileWindow.start);
        const fertileReminderDate = new Date(fertileStartDate);
        fertileReminderDate.setDate(fertileReminderDate.getDate() - 1);
        fertileReminderDate.setHours(hours, minutes, 0, 0);

        if (fertileReminderDate > now) {
          await this.scheduleNotification(
            'fertile_soon',
            'Doğurganlık Penceresi 🌟',
            'Doğurganlık pencereniz yarın başlıyor. Hamilelik planlıyorsanız bu günleri değerlendirin.',
            fertileReminderDate
          );
        }
      }

      // 3. Gecikme Bildirimi (tahmini tarihten 2 gün sonra)
      // ✅ DÜZELTME: isCurrentCycleActive mantığı düzeltildi
      // Aktif döngü = endDate yok = hâlâ bekliyoruz → gecikme bildirimi gönder
      // Döngü kapanmışsa (endDate var) → adet gelmiş, gecikme bildirimine gerek yok
      const isCurrentCycleActive = !latestCycle.endDate; // endDate yoksa aktif

      if (isCurrentCycleActive) {
        const lateReminderDate = new Date(nextPeriodDate);
        lateReminderDate.setDate(lateReminderDate.getDate() + 2);
        lateReminderDate.setHours(hours, minutes, 0, 0);

        if (lateReminderDate > now) {
          await this.scheduleNotification(
            'period_late',
            'Gecikme Olabilir mi? 🗓️',
            'Adet gününüz 2 gün gecikmiş görünüyor. Lütfen durumu kaydedin.',
            lateReminderDate
          );
        }
      }
    } catch (e) {
      console.warn('Failed to schedule cycle notifications:', e);
    }
  }

  /**
   * Helper: Tekil bildirim planla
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
