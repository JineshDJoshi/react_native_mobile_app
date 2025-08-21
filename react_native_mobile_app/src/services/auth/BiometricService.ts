import ReactNativeBiometrics from 'react-native-biometrics';
import { Platform } from 'react-native';

export interface BiometricType {
  available: boolean;
  type: 'TouchID' | 'FaceID' | 'Biometrics' | null;
  error?: string;
}

export class BiometricService {
  private static rnBiometrics = new ReactNativeBiometrics({
    allowDeviceCredentials: true,
  });

  /**
   * Check if biometric authentication is available on the device
   */
  static async isAvailable(): Promise<boolean> {
    try {
      const { available } = await this.rnBiometrics.isSensorAvailable();
      return available;
    } catch (error) {
      console.error('Biometric availability check failed:', error);
      return false;
    }
  }

  /**
   * Get the type of biometric authentication available
   */
  static async getBiometricType(): Promise<BiometricType> {
    try {
      const { available, biometryType } = await this.rnBiometrics.isSensorAvailable();
      
      if (!available) {
        return {
          available: false,
          type: null,
          error: 'Biometric authentication not available',
        };
      }

      return {
        available: true,
        type: biometryType as 'TouchID' | 'FaceID' | 'Biometrics',
      };
    } catch (error) {
      console.error('Failed to get biometric type:', error);
      return {
        available: false,
        type: null,
        error: 'Failed to check biometric type',
      };
    }
  }

  /**
   * Get supported biometric types
   */
  static async getSupportedTypes(): Promise<string[]> {
    try {
      const { available, biometryType } = await this.rnBiometrics.isSensorAvailable();
      
      if (!available || !biometryType) {
        return [];
      }

      return [biometryType];
    } catch (error) {
      console.error('Failed to get supported biometric types:', error);
      return [];
    }
  }

  /**
   * Authenticate user with biometrics
   */
  static async authenticate(reason: string = 'Please authenticate'): Promise<boolean> {
    try {
      const { available } = await this.rnBiometrics.isSensorAvailable();
      
      if (!available) {
        throw new Error('Biometric authentication not available');
      }

      const { success, error } = await this.rnBiometrics.simplePrompt({
        promptMessage: reason,
        cancelButtonText: 'Cancel',
      });

      if (error) {
        console.error('Biometric authentication error:', error);
        return false;
      }

      return success;
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      throw new Error('Biometric authentication failed');
    }
  }

  /**
   * Create biometric signature (for advanced security)
   */
  static async createSignature(payload: string): Promise<{ signature: string; success: boolean }> {
    try {
      const { available } = await this.rnBiometrics.isSensorAvailable();
      
      if (!available) {
        throw new Error('Biometric authentication not available');
      }

      // Check if keys exist
      const { keysExist } = await this.rnBiometrics.biometricKeysExist();
      
      if (!keysExist) {
        // Create keys if they don't exist
        await this.rnBiometrics.createKeys();
      }

      const { success, signature, error } = await this.rnBiometrics.createSignature({
        promptMessage: 'Please authenticate to create signature',
        payload,
        cancelButtonText: 'Cancel',
      });

      if (error) {
        console.error('Signature creation error:', error);
        throw new Error(error);
      }

      return { signature: signature || '', success };
    } catch (error) {
      console.error('Failed to create biometric signature:', error);
      throw error;
    }
  }

  /**
   * Delete biometric keys
   */
  static async deleteKeys(): Promise<boolean> {
    try {
      const { keysDeleted } = await this.rnBiometrics.deleteKeys();
      return keysDeleted;
    } catch (error) {
      console.error('Failed to delete biometric keys:', error);
      return false;
    }
  }

  /**
   * Check if biometric keys exist
   */
  static async keysExist(): Promise<boolean> {
    try {
      const { keysExist } = await this.rnBiometrics.biometricKeysExist();
      return keysExist;
    } catch (error) {
      console.error('Failed to check if keys exist:', error);
      return false;
    }
  }

  /**
   * Get user-friendly biometric type name
   */
  static getBiometricTypeName(type: string): string {
    switch (type) {
      case 'TouchID':
        return 'Touch ID';
      case 'FaceID':
        return 'Face ID';
      case 'Biometrics':
        return Platform.OS === 'android' ? 'Fingerprint' : 'Biometrics';
      default:
        return 'Biometric Authentication';
    }
  }

  /**
   * Check if device credentials are available as fallback
   */
  static async hasDeviceCredentials(): Promise<boolean> {
    try {
      // This is a simplified check - in a real app, you might want to use
      // react-native-keychain or other methods to check for device credentials
      const { available } = await this.rnBiometrics.isSensorAvailable();
      return available;
    } catch (error) {
      console.error('Failed to check device credentials:', error);
      return false;
    }
  }

  /**
   * Show biometric prompt with custom options
   */
  static async authenticateWithOptions(options: {
    title?: string;
    subtitle?: string;
    description?: string;
    fallbackTitle?: string;
    negativeTitle?: string;
  }): Promise<boolean> {
    try {
      const { available } = await this.rnBiometrics.isSensorAvailable();
      
      if (!available) {
        throw new Error('Biometric authentication not available');
      }

      const { success, error } = await this.rnBiometrics.simplePrompt({
        promptMessage: options.title || 'Authenticate',
        cancelButtonText: options.negativeTitle || 'Cancel',
      });

      if (error) {
        console.error('Biometric authentication error:', error);
        return false;
      }

      return success;
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      return false;
    }
  }
}