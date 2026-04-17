import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import i18n from '../i18n';

const PIN_KEY = 'adetim_secure_pin';

export class SecurityService {
  /**
   * Sets a new PIN code in SecureStore
   */
  static async setPin(pin: string): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(PIN_KEY, pin);
      return true;
    } catch (error) {
      console.error('Error saving PIN:', error);
      return false;
    }
  }

  /**
   * Validates a given PIN against the stored PIN
   */
  static async validatePin(pin: string): Promise<boolean> {
    try {
      const storedPin = await SecureStore.getItemAsync(PIN_KEY);
      return storedPin === pin;
    } catch (error) {
      console.error('Error validating PIN:', error);
      return false;
    }
  }

  /**
   * Removes the stored PIN
   */
  static async removePin(): Promise<boolean> {
    try {
      await SecureStore.deleteItemAsync(PIN_KEY);
      return true;
    } catch (error) {
      console.error('Error removing PIN:', error);
      return false;
    }
  }

  /**
   * Checks if a PIN is currently set
   */
  static async hasPin(): Promise<boolean> {
    try {
      const storedPin = await SecureStore.getItemAsync(PIN_KEY);
      return storedPin !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Checks if device supports biometric authentication
   */
  static async checkBiometricSupport(): Promise<{
    supported: boolean;
    hasHardware: boolean;
    isEnrolled: boolean;
  }> {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    
    return {
      supported: hasHardware && isEnrolled,
      hasHardware,
      isEnrolled
    };
  }

  /**
   * Prompts the user for biometric authentication
   */
  static async authenticateBiometric(promptMessage?: string): Promise<boolean> {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage || i18n.t('security.verify_prompt'),
        fallbackLabel: i18n.t('security.use_pin'),
        cancelLabel: i18n.t('security.cancel'),
        disableDeviceFallback: false,
      });
      return result.success;
    } catch (error) {
      console.error('Biometric authentication error:', error);
      return false;
    }
  }
}
