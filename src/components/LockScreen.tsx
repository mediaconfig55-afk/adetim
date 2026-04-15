import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Vibration } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { SecurityService } from '../services/SecurityService';

const { width } = Dimensions.get('window');

interface LockScreenProps {
  onUnlock: () => void;
  isBiometricEnabled: boolean;
  isPinSetupMode?: boolean; // If true, we are setting a new PIN
  onSetupComplete?: (pin: string) => void;
}

export default function LockScreen({ 
  onUnlock, 
  isBiometricEnabled,
  isPinSetupMode = false,
  onSetupComplete
}: LockScreenProps) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>(isPinSetupMode ? 'enter' : 'enter');
  
  const shakeOffset = useSharedValue(0);
  const dotsOpacity = useSharedValue(1);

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

  const shakeAnimation = () => {
    Vibration.vibrate(50);
    shakeOffset.value = withSequence(
      withTiming(10, { duration: 50 }),
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
    
    dotsOpacity.value = withSequence(
      withTiming(0.5, { duration: 100 }),
      withTiming(1, { duration: 100 })
    );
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
          setTimeout(() => {
            setPin('');
          }, 400);
        }
      }
    } else {
      // Validate PIN
      const isValid = await SecurityService.validatePin(completedPin);
      if (isValid) {
        onUnlock();
      } else {
        shakeAnimation();
        setTimeout(() => {
          setPin('');
        }, 400);
      }
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeOffset.value }],
    opacity: dotsOpacity.value,
  }));

  const getTitleMsg = () => {
    if (isPinSetupMode) {
      return step === 'enter' ? t('security.enter_new_pin', 'Yeni PIN Belirleyin') : t('security.confirm_pin', 'PIN\'i Onaylayın');
    }
    return t('security.enter_pin', 'PIN Giriniz');
  };

  const renderDots = () => {
    const dots = [];
    for (let i = 0; i < 4; i++) {
        const isActive = i < pin.length;
        const isError = shakeOffset.value !== 0;
        
        let bgColor = 'rgba(255,255,255,0.3)';
        if (isActive) bgColor = '#FFF';
        if (isError) bgColor = '#EF4444';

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
    <LinearGradient
      colors={['#FF6B8A', '#E84570']}
      style={styles.container}
    >
      <View style={styles.header}>
        <MaterialCommunityIcons name="lock" size={48} color="#FFF" style={styles.icon} />
        <Text style={styles.title}>{getTitleMsg()}</Text>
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
            <TouchableOpacity 
              style={styles.actionButton} 
              onPress={handleBiometricAuth}
            >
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
