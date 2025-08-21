import * as Keychain from 'react-native-keychain';

export interface StoredCredentials {
  username: string;
  password: string;
}

export interface KeychainOptions {
  accessGroup?: string;
  authenticationType?: Keychain.AUTHENTICATION_TYPE;
  accessControl?: Keychain.ACCESS_CONTROL;
  touchID?: boolean;
  showModal?: boolean;
  kLocalizedFallbackTitle?: string;
}

export class KeychainService {
  private static readonly SERVICE = 'ProductivitySuite';
  
  /**
   * Store credentials securely in keychain
   */
  static async setCredentials(
    username: string, 
    password: string,
    options?: KeychainOptions
  ): Promise<boolean> {
    try {
      const keychainOptions: Keychain.Options = {
        service: this.SERVICE,
        ...options,
      };

      await Keychain.setCredentials(username, password, keychainOptions);
      return true;
    } catch (error) {
      console.error('Failed to store credentials:', error);
      return false;
    }
  }

  /**
   * Retrieve credentials from keychain
   */
  static async getCredentials(options?: KeychainOptions): Promise<StoredCredentials | null> {
    try {
      const keychainOptions: Keychain.Options = {
        service: this.SERVICE,
        ...options,
      };

      const credentials = await Keychain.getCredentials(keychainOptions);
      
      if (credentials && credentials.username && credentials.password) {
        return {
          username: credentials.username,
          password: credentials.password,
        };
      }
      
      return null;
    } catch (error) {
      console.error('Failed to retrieve credentials:', error);
      return null;
    }
  }

  /**
   * Clear stored credentials
   */
  static async clearCredentials(): Promise<boolean> {
    try {
      await Keychain.resetCredentials(this.SERVICE);
      return true;
    } catch (error) {
      console.error('Failed to clear credentials:', error);
      return false;
    }
  }

  /**
   * Check if credentials exist
   */
  static async hasCredentials(): Promise<boolean> {
    try {
      const credentials = await Keychain.getCredentials({ service: this.SERVICE });
      return !!(credentials && credentials.username && credentials.password);
    } catch (error) {
      console.error('Failed to check credentials:', error);
      return false;
    }
  }

  /**
   * Store generic data securely
   */
  static async setSecureData(key: string, data: string): Promise<boolean> {
    try {
      await Keychain.setCredentials(key, data, {
        service: `${this.SERVICE}_${key}`,
      });
      return true;
    } catch (error) {
      console.error(`Failed to store secure data for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Retrieve generic data securely
   */
  static async getSecureData(key: string): Promise<string | null> {
    try {
      const result = await Keychain.getCredentials({
        service: `${this.SERVICE}_${key}`,
      });
      
      return result ? result.password : null;
    } catch (error) {
      console.error(`Failed to retrieve secure data for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Remove generic secure data
   */
  static async removeSecureData(key: string): Promise<boolean> {
    try {
      await Keychain.resetCredentials(`${this.SERVICE}_${key}`);
      return true;
    } catch (error) {
      console.error(`Failed to remove secure data for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Get all stored services
   */
  static async getAllServices(): Promise<string[]> {
    try {
      const allCredentials = await Keychain.getAllCredentials();
      return Object.keys(allCredentials || {});
    } catch (error) {
      console.error('Failed to get all services:', error);
      return [];
    }
  }

  /**
   * Store biometric credentials with enhanced security
   */
  static async setBiometricCredentials(
    username: string,
    password: string
  ): Promise<boolean> {
    try {
      const options: Keychain.Options = {
        service: this.SERVICE,
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
        authenticationType: Keychain.AUTHENTICATION_TYPE.BIOMETRICS,
        touchID: true,
        showModal: true,
        kLocalizedFallbackTitle: 'Use Passcode',
      };

      await Keychain.setCredentials(username, password, options);
      return true;
    } catch (error) {
      console.error('Failed to store biometric credentials:', error);
      return false;
    }
  }

  /**
   * Get biometric credentials with authentication
   */
  static async getBiometricCredentials(): Promise<StoredCredentials | null> {
    try {
      const options: Keychain.Options = {
        service: this.SERVICE,
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
        authenticationType: Keychain.AUTHENTICATION_TYPE.BIOMETRICS,
        touchID