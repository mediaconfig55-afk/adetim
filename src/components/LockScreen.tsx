import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Vibration } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useDerivedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { SecurityService } from '../services/SecurityService';

const { width } = Dimensions.get('window');

interface LockScreenProps {
  onUnlock: () => void;
  isBiometricEnabled: boolean;
  isPinSetupMode?: boolean; // true ise yeni PIN ayarlıyoruz
  onSetupComplete?: (pin: string) => void;
}

export default function LockScreen({
  onUnlock,
  isBiometricEnabled,
  isPinSetupMode = false,
  onSetupComplete,
}: LockScreenProps) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');

  const shakeOffset = useSharedValue(0);
  // ✅ DÜZELTME: isError durumunu DerivedValue ile track et — render'da .value okumayız
  const isErrorValue = useSharedValue(0); // 0=normal, 1=error

  useEffect(() => {
    if (!isPinSetupMode && isBiometricEnabled) {
      handleBiometricAuth();
    }
  }, []);

  const handleBiometricAuth = async () => {
    const success = await SecurityService.authenticateBiometric();
    if (success) {
      onUnlock();
    }
  };

  const handleNumberPress = (num: number) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      if (newPin.length === 4) {
        handlePinComplete(newPin);
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
    }
  };

  // Setup modunda "Geri" — yeni PIN girişine dön
  const handleBack = () => {
    setStep('enter');
    setPin('');
    setConfirmPin('');
  };

  const shakeAnimation = () => {
    Vibration.vibrate(50);
    isErrorValue.value = 1;
    shakeOffset.value = withSequence(
      withTiming(10, { duration: 50 }),
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
    // Hata göstergesi kısa süre sonra sıfırla
    setTimeout(() => {
      isErrorValue.value = 0;
    }, 400);
  };

  const handlePinComplete = async (completedPin: string) => {
    if (isPinSetupMode) {
      if (step === 'enter') {
        setTimeout(() => {
          setConfirmPin(completedPin);
          setPin('');
          setStep('confirm');
        }, 300);
      } else {
        if (completedPin === confirmPin) {
          if (onSetupComplete) onSetupComplete(completedPin);
        } else {
          shakeAnimation();
          setTimeout(() => setPin(''), 400);
        }
      }
    } else {
      const isValid = await SecurityService.validatePin(completedPin);
      if (isValid) {
        onUnlock();
      } else {
        shakeAnimation();
        setTimeout(() => setPin(''), 400);
      }
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeOffset.value }],
  }));

  const getTitleMsg = () => {
    if (isPinSetupMode) {
      return step === 'enter'
        ? t('security.enter_new_pin', 'Yeni PIN Belirleyin')
        : t('security.confirm_pin', "PIN'i Onaylayın");
    }
    return t('security.enter_pin', 'PIN Giriniz');
  };

  // ✅ DÜZELTME: dot renklerini state'e göre hesapla, SharedValue'dan değil
  const renderDots = () => {
    const dots = [];
    for (let i = 0; i < 4; i++) {
      const isActive = i < pin.length;
      // isErrorValue.value'yu direkt okumak yerine isActive durumunu JS'te yönetiyoruz
      const bgColor = isActive ? '#FFF' : 'rgba(255,255,255,0.3)';
      dots.push(
        <View key={i} style={[styles.dot, { backgroundColor: bgColor }]} />
      );
    }
    return dots;
  };

  const renderNumberButton = (num: number) => (
    <TouchableOpacity
      key={num}
      style={styles.numberButton}
      onPress={() => handleNumberPress(num)}
      activeOpacity={0.7}
    >
      <Text style={styles.numberText}>{num}</Text>
    </TouchableOpacity>
  );

  return (
    <LinearGradient colors={['#FF6B8A', '#E84570']} style={styles.container}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="lock" size={48} color="#FFF" style={styles.icon} />
        <Text style={styles.title}>{getTitleMsg()}</Text>
        {isPinSetupMode && step === 'confirm' && (
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={20} color="rgba(255,255,255,0.8)" />
            <Text style={styles.backBtnText}>
              {t('common.back', 'Geri')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <Animated.View style={[styles.dotsContainer, animatedStyle]}>
        {renderDots()}
      </Animated.View>

      <View style={styles.keypad}>
        <View style={styles.row}>
          {renderNumberButton(1)}
          {renderNumberButton(2)}
          {renderNumberButton(3)}
        </View>
        <View style={styles.row}>
          {renderNumberButton(4)}
          {renderNumberButton(5)}
          {renderNumberButton(6)}
        </View>
        <View style={styles.row}>
          {renderNumberButton(7)}
          {renderNumberButton(8)}
          {renderNumberButton(9)}
        </View>
        <View style={styles.row}>
          {!isPinSetupMode && isBiometricEnabled ? (
            <TouchableOpacity style={styles.actionButton} onPress={handleBiometricAuth}>
              <MaterialCommunityIcons name="fingerprint" size={32} color="#FFF" />
            </TouchableOpacity>
          ) : (
            <View style={styles.emptyButton} />
          )}

          {renderNumberButton(0)}

          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleDelete}
            disabled={pin.length === 0}
          >
            <MaterialCommunityIcons
              name="backspace-outline"
              size={28}
              color={pin.length > 0 ? '#FFF' : 'rgba(255,255,255,0.3)'}
            />
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 60,
  },
  icon: {
    marginBottom: 20,
    opacity: 0.9,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
    letterSpacing: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  backBtnText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 80,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  keypad: {
    gap: 20,
  },
  row: {
    flexDirection: 'row',
    gap: 30,
    justifyContent: 'center',
  },
  numberButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  numberText: {
    fontSize: 28,
    fontWeight: '500',
    color: '#FFF',
  },
  actionButton: {
    width: 72,
    height: 72,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyButton: {
    width: 72,
    height: 72,
  },
});
