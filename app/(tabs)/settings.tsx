import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert, Modal, Linking, Platform,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useAppStore } from '../../src/stores/appStore';
import { getActiveTheme, LightTheme, DarkTheme, VIPColors, CyclePhaseColors } from '../../src/themes';
import LockScreen from '../../src/components/LockScreen';
import { SecurityService } from '../../src/services/SecurityService';
import { NotificationService } from '../../src/services/NotificationService';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

interface SettingItem {
  icon: IconName;
  label: string;
  color: string;
  type: 'navigate' | 'toggle';
  value?: boolean;
  onToggle?: () => void;
  onPress?: () => void;
}

export default function SettingsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const theme = getActiveTheme(isDarkMode, settings?.theme || 'default');

  const [showPinSetup, setShowPinSetup] = useState(false);
  const [showPinRemove, setShowPinRemove] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showUnitsModal, setShowUnitsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const handlePinToggle = () => {
    if (settings.isPinEnabled) {
      setShowPinRemove(true);
    } else {
      setShowPinSetup(true);
    }
  };

  const handleBiometricToggle = async () => {
    if (!settings.isPinEnabled && !settings.biometricEnabled) {
      Alert.alert(t('settings.error', 'Hata'), t('security.enable_pin_first', 'Önce PIN kilidini aktif etmelisiniz.'));
      return;
    }

    if (settings.biometricEnabled) {
      updateSettings({ biometricEnabled: false });
    } else {
      const support = await SecurityService.checkBiometricSupport();
      if (support.supported) {
        const success = await SecurityService.authenticateBiometric(t('security.verify_to_enable', 'Aktifleştirmek için doğrulayın'));
        if (success) {
          updateSettings({ biometricEnabled: true });
        }
      } else {
        Alert.alert(t('settings.error', 'Hata'), t('security.biometric_not_supported', 'Cihazınızda biyometrik kimlik doğrulama desteklenmiyor veya ayarlanmamış.'));
      }
    }
  };

  const onPinSetupComplete = async (pin: string) => {
    await SecurityService.setPin(pin);
    updateSettings({ isPinEnabled: true });
    setShowPinSetup(false);
  };

  const onPinRemoveComplete = async () => {
    await SecurityService.removePin();
    updateSettings({ isPinEnabled: false, biometricEnabled: false });
    setShowPinRemove(false);
  };

  const handleNotificationToggle = async () => {
    if (settings.notificationsEnabled) {
      updateSettings({ notificationsEnabled: false });
    } else {
      const granted = await NotificationService.requestPermissionsAsync();
      if (granted) {
        updateSettings({ notificationsEnabled: true });
      } else {
        Alert.alert(
          t('settings.error', 'Hata'),
          t('settings.notification_permission_denied', 'Bildirim izni alınamadı. Lütfen cihaz ayarlarından izin verin.')
        );
      }
    }
  };

  // Theme handler
  const handleThemePress = () => {
    setShowThemeModal(true);
  };

  // Units handler
  const handleUnitsPress = () => {
    setShowUnitsModal(true);
  };

  // Privacy handler
  const handlePrivacyPress = () => {
    setShowPrivacyModal(true);
  };

  // Rate app handler
  const handleRateApp = () => {
    const storeUrl = Platform.OS === 'ios'
      ? 'https://apps.apple.com/app/adetim/id0000000000'
      : 'https://play.google.com/store/apps/details?id=com.adetakvim.app';
    Linking.openURL(storeUrl).catch(() => {
      Alert.alert('Hata', 'Mağaza açılamadı.');
    });
  };

  const sections: { title: string; items: SettingItem[] }[] = [
    {
      title: t('settings.general'),
      items: [
        {
          icon: 'refresh', label: t('settings.cycle_settings'), color: theme.primary, type: 'navigate',
          onPress: () => Alert.alert(t('settings.cycle_settings'), `${t('setup.cycle_length')}: ${settings.defaultCycleLength} gün\n${t('setup.period_length')}: ${settings.defaultPeriodLength} gün`),
        },
        { 
          icon: 'bell-outline', 
          label: t('settings.notifications'), 
          color: '#D4A76A', 
          type: 'toggle',
          value: settings.notificationsEnabled,
          onToggle: handleNotificationToggle
        },
        {
          icon: 'translate', label: t('settings.language'), color: '#5B8DEF', type: 'navigate',
          onPress: () => {
            Alert.alert(t('settings.language'), 'Dil seçin:', [
              { text: 'Türkçe', onPress: () => updateSettings({ language: 'tr' }) },
              { text: 'English', onPress: () => updateSettings({ language: 'en' }) },
              { text: t('common.cancel'), style: 'cancel' },
            ]);
          },
        },
        {
          icon: 'ruler', label: t('settings.units'), color: '#B47AEA', type: 'navigate',
          onPress: handleUnitsPress,
        },
      ],
    },
    {
      title: t('settings.appearance'),
      items: [
        { icon: 'moon-waning-crescent', label: t('settings.dark_mode'), color: '#6B6580', type: 'toggle', value: isDarkMode, onToggle: toggleDarkMode },
        { icon: 'palette-outline', label: t('settings.theme'), color: theme.primary, type: 'navigate', onPress: handleThemePress },
      ],
    },
    {
      title: t('settings.security'),
      items: [
        { 
          icon: 'lock-outline', 
          label: t('settings.pin_lock'), 
          color: theme.primary, 
          type: 'toggle', 
          value: settings.isPinEnabled, 
          onToggle: handlePinToggle 
        },
        { 
          icon: 'fingerprint', 
          label: t('settings.biometric'), 
          color: '#26D9B0', 
          type: 'toggle', 
          value: settings.biometricEnabled, 
          onToggle: handleBiometricToggle 
        },
      ],
    },
    {
      title: t('settings.backup'),
      items: [
        {
          icon: 'cloud-upload-outline', label: t('settings.backup_data'), color: '#5B8DEF', type: 'navigate',
          onPress: () => Alert.alert(t('settings.backup_data'), 'Yakında kullanıma sunulacak...'),
        },
        {
          icon: 'cloud-download-outline', label: t('settings.restore_data'), color: '#26D9B0', type: 'navigate',
          onPress: () => Alert.alert(t('settings.restore_data'), 'Yakında kullanıma sunulacak...'),
        },
      ],
    },
    {
      title: t('settings.about'),
      items: [
        {
          icon: 'information-outline', label: `${t('settings.version')} 1.0.0`, color: '#9890A5', type: 'navigate',
          onPress: () => Alert.alert('ADETİM', 'Sürüm 1.0.0\n\nSağlığınız için özenle tasarlandı ❤️\n\n© 2026 Adetim App'),
        },
        {
          icon: 'email-outline', label: t('settings.support', 'Destek ekibiyle iletişime geç'), color: '#5B8DEF', type: 'navigate',
          onPress: () => Linking.openURL('mailto:destek@adetim.app').catch(() => Alert.alert('Hata', 'E-posta uygulaması açılamadı.')),
        },
        {
          icon: 'shield-check-outline', label: t('settings.privacy'), color: '#6B6580', type: 'navigate',
          onPress: handlePrivacyPress,
        },
        {
          icon: 'star-outline', label: t('settings.rate_app'), color: '#D4A76A', type: 'navigate',
          onPress: handleRateApp,
        },
      ],
    },
  ];

  return (
    <>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={[styles.contentContainer, { paddingTop: insets.top + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>{t('settings.title')}</Text>
          <View style={[styles.appBadge, { backgroundColor: theme.surface }]}>
            <LinearGradient colors={[theme.primary, theme.primaryLight]} style={styles.appLogo}>
              <MaterialCommunityIcons name="heart-pulse" size={20} color="#FFF" />
            </LinearGradient>
            <View>
              <Text style={[styles.appName, { color: theme.text }]}>ADETİM</Text>
              <Text style={[styles.appVersion, { color: '#D4A76A' }]}>Pro • v1.0.0</Text>
            </View>
            <View style={styles.vipBadge}>
              <Text style={styles.vipText}>VIP</Text>
            </View>
          </View>
        </View>

        {sections.map((section, si) => (
          <Animated.View key={section.title} entering={FadeInDown.delay(80 * si)}>
            <Text style={[styles.sectionTitle, { color: theme.textTertiary }]}>{section.title}</Text>
            <View style={[styles.sectionCard, { backgroundColor: theme.surface }]}>
              {section.items.map((item, ii) => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.settingRow, ii < section.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider }]}
                  activeOpacity={item.type === 'toggle' ? 1 : 0.6}
                  onPress={item.type === 'toggle' ? item.onToggle : item.onPress}
                >
                  <LinearGradient
                    colors={[item.color + '20', item.color + '08']}
                    style={styles.settingIcon}
                  >
                    <MaterialCommunityIcons name={item.icon} size={20} color={item.color} />
                  </LinearGradient>
                  <Text style={[styles.settingLabel, { color: theme.text }]}>{item.label}</Text>
                  {item.type === 'toggle' ? (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: isDarkMode ? '#2D2845' : '#D1D5DB', true: theme.primary }}
                      thumbColor="#FFF"
                    />
                  ) : (
                    <MaterialCommunityIcons name="chevron-right" size={22} color={theme.textTertiary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        ))}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textTertiary }]}>
            ADETİM © 2026
          </Text>
          <Text style={[styles.footerText, { color: '#D4A76A' }]}>
            Sevgiyle yapıldı ❤️
          </Text>
        </View>
      </ScrollView>

      {/* Theme Modal */}
      <Modal visible={showThemeModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>🎨 {t('settings.theme')}</Text>
            {[
              { key: 'default', label: 'Klasik Rose', color: '#E8446A', icon: 'heart' as IconName },
              { key: 'ocean', label: 'Okyanus', color: '#5B8DEF', icon: 'waves' as IconName },
              { key: 'forest', label: 'Orman', color: '#26D9B0', icon: 'pine-tree' as IconName },
              { key: 'royal', label: 'Kraliyet', color: '#B47AEA', icon: 'crown' as IconName },
              { key: 'gold', label: 'Altın', color: '#D4A76A', icon: 'star' as IconName },
            ].map((t_item) => (
              <TouchableOpacity
                key={t_item.key}
                style={[
                  styles.themeOption,
                  { borderColor: theme.divider },
                  settings.theme === t_item.key && { borderColor: t_item.color, backgroundColor: t_item.color + '10' },
                ]}
                onPress={() => {
                  updateSettings({ theme: t_item.key });
                  setShowThemeModal(false);
                }}
              >
                <View style={[styles.themeColorDot, { backgroundColor: t_item.color }]}>
                  <MaterialCommunityIcons name={t_item.icon} size={16} color="#FFF" />
                </View>
                <Text style={[styles.themeLabel, { color: theme.text }]}>{t_item.label}</Text>
                {settings.theme === t_item.key && (
                  <MaterialCommunityIcons name="check-circle" size={22} color={t_item.color} />
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={[styles.modalCloseBtn, { backgroundColor: theme.primary }]} onPress={() => setShowThemeModal(false)}>
              <Text style={styles.modalCloseBtnText}>{t('common.done', 'Tamam')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Units Modal */}
      <Modal visible={showUnitsModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>📏 {t('settings.units')}</Text>
            
            <Text style={[styles.unitSectionLabel, { color: theme.textSecondary }]}>{t('log.temperature', 'Sıcaklık')}</Text>
            <View style={styles.unitRow}>
              {(['celsius', 'fahrenheit'] as const).map((unit) => (
                <TouchableOpacity
                  key={unit}
                  style={[
                    styles.unitOption,
                    { borderColor: theme.divider },
                    settings.temperatureUnit === unit && { borderColor: '#E8446A', backgroundColor: '#E8446A10' },
                  ]}
                  onPress={() => updateSettings({ temperatureUnit: unit })}
                >
                  <Text style={[styles.unitText, { color: settings.temperatureUnit === unit ? '#E8446A' : theme.text }]}>
                    {unit === 'celsius' ? '°C' : '°F'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.unitSectionLabel, { color: theme.textSecondary }]}>{t('log.weight', 'Kilo')}</Text>
            <View style={styles.unitRow}>
              {(['kg', 'lb'] as const).map((unit) => (
                <TouchableOpacity
                  key={unit}
                  style={[
                    styles.unitOption,
                    { borderColor: theme.divider },
                    settings.weightUnit === unit && { borderColor: '#26D9B0', backgroundColor: '#26D9B010' },
                  ]}
                  onPress={() => updateSettings({ weightUnit: unit })}
                >
                  <Text style={[styles.unitText, { color: settings.weightUnit === unit ? '#26D9B0' : theme.text }]}>
                    {unit.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={[styles.modalCloseBtn, { backgroundColor: theme.primary }]} onPress={() => setShowUnitsModal(false)}>
              <Text style={styles.modalCloseBtnText}>{t('common.done', 'Tamam')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Privacy Modal */}
      <Modal visible={showPrivacyModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface, maxHeight: '80%' }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>🔒 {t('settings.privacy')}</Text>
              
              <Text style={[styles.privacyText, { color: theme.textSecondary }]}>
                {`ADETİM Gizlilik Politikası\n\nSon güncelleme: 10 Nisan 2026\n\n1. VERİ TOPLAMA\nADETİM uygulaması, verilerinizi yalnızca cihazınızda saklar. Hiçbir kişisel veri sunucularımıza gönderilmez.\n\n2. VERİ GÜVENLİĞİ\nTüm verileriniz cihazınızda şifrelenmiş olarak saklanır. PIN ve biyometrik kimlik doğrulama ile ek güvenlik sağlanır.\n\n3. ÜÇÜNCÜ TARAF PAYLAŞIMI\nVerileriniz hiçbir üçüncü taraf ile paylaşılmaz.\n\n4. VERİ SİLME\nUygulamayı kaldırdığınızda tüm verileriniz cihazınızdan silinir.\n\n5. ÇEREZLer\nUygulama çerez kullanmaz.\n\n6. İLETİŞİM\nSorularınız için: destek@adetim.app\n\nBu gizlilik politikası zaman zaman güncellenebilir. Güncellemeler uygulama içinde bildirilir.`}
              </Text>
            </ScrollView>
            <TouchableOpacity style={[styles.modalCloseBtn, { backgroundColor: theme.primary }]} onPress={() => setShowPrivacyModal(false)}>
              <Text style={styles.modalCloseBtnText}>{t('common.done', 'Tamam')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* PIN Setup Overlay */}
      {showPinSetup && (
        <LockScreen 
          onUnlock={() => setShowPinSetup(false)}
          isBiometricEnabled={false}
          isPinSetupMode={true}
          onSetupComplete={onPinSetupComplete}
        />
      )}

      {/* PIN Remove Overlay */}
      {showPinRemove && (
        <LockScreen 
          onUnlock={onPinRemoveComplete}
          isBiometricEnabled={settings.biometricEnabled}
          isPinSetupMode={false}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 120 },
  header: { marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 16, letterSpacing: 0.5 },
  appBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, borderRadius: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 4,
  },
  appLogo: {
    width: 44, height: 44, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  appName: { fontSize: 16, fontWeight: '700' },
  appVersion: { fontSize: 12, fontWeight: '600' },
  vipBadge: {
    marginLeft: 'auto',
    backgroundColor: '#D4A76A',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  vipText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  sectionTitle: { fontSize: 12, fontWeight: '700', marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 1 },
  sectionCard: {
    borderRadius: 20, marginBottom: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 4,
  },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, gap: 12,
  },
  settingIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  settingLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  footer: { alignItems: 'center', marginTop: 20, gap: 4 },
  footerText: { fontSize: 12, fontWeight: '400' },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    marginBottom: 10,
    gap: 12,
  },
  themeColorDot: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  unitSectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    marginTop: 8,
  },
  unitRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  unitOption: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
  },
  unitText: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalCloseBtn: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  modalCloseBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  privacyText: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
  },
});
