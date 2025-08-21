import { LoginCredentials, RegisterCredentials, AuthResponse, User } from '@/types';
import { httpClient } from '@/services/api/httpClient';
import { KeychainService } from './KeychainService';

export class AuthService {
  private static readonly AUTH_ENDPOINTS = {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/profile',
    VERIFY_EMAIL: '/auth/verify-email',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  };

  /**
   * Login user with email and password
   */
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await httpClient.post<AuthResponse>(
        this.AUTH_ENDPOINTS.LOGIN,
        credentials
      );

      // Store tokens securely
      if (response.data.token) {
        await KeychainService.setAuthToken(response.data.token);
      }
      
      if (response.data.refreshToken) {
        await KeychainService.setRefreshToken(response.data.refreshToken);
      }

      return response.data;
    } catch (error: any) {
      console.error('Login failed:', error);
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  }

  /**
   * Register new user
   */
  static async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    try {
      const response = await httpClient.post<AuthResponse>(
        this.AUTH_ENDPOINTS.REGISTER,
        credentials
      );

      // Store tokens securely
      if (response.data.token) {
        await KeychainService.setAuthToken(response.data.token);
      }
      
      if (response.data.refreshToken) {
        await KeychainService.setRefreshToken(response.data.refreshToken);
      }

      return response.data;
    } catch (error: any) {
      console.error('Registration failed:', error);
      throw new Error(error.response?.data?.message || 'Registration failed');
    }
  }

  /**
   * Refresh authentication token
   */
  static async refreshToken(currentToken?: string): Promise<AuthResponse> {
    try {
      const refreshToken = await KeychainService.getRefreshToken();
      
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await httpClient.post<AuthResponse>(
        this.AUTH_ENDPOINTS.REFRESH,
        { refreshToken },
        {
          headers: currentToken ? { Authorization: `Bearer ${currentToken}` } : undefined,
        }
      );

      // Update stored tokens
      if (response.data.token) {
        await KeychainService.setAuthToken(response.data.token);
      }
      
      if (response.data.refreshToken) {
        await KeychainService.setRefreshToken(response.data.refreshToken);
      }

      return response.data;
    } catch (error: any) {
      console.error('Token refresh failed:', error);
      // Clear stored tokens on refresh failure
      await this.clearStoredTokens();
      throw new Error(error.response?.data?.message || 'Token refresh failed');
    }
  }

  /**
   * Logout user
   */
  static async logout(token?: string): Promise<void> {
    try {
      if (token) {
        await httpClient.post(
          this.AUTH_ENDPOINTS.LOGOUT,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }
    } catch (error) {
      console.warn('Logout API call failed:', error);
      // Continue with local cleanup even if API call fails
    } finally {
      // Always clear stored tokens
      await this.clearStoredTokens();
    }
  }

  /**
   * Get current user profile
   */
  static async getProfile(token: string): Promise<User> {
    try {
      const response = await httpClient.get<User>(
        this.AUTH_ENDPOINTS.PROFILE,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('Failed to get user profile:', error);
      throw new Error(error.response?.data?.message || 'Failed to get profile');
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(
    token: string,
    updates: Partial<User>
  ): Promise<User> {
    try {
      const response = await httpClient.put<User>(
        this.AUTH_ENDPOINTS.PROFILE,
        updates,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('Failed to update profile:', error);
      throw new Error(error.response?.data?.message || 'Failed to update profile');
    }
  }

  /**
   * Send password reset email
   */
  static async forgotPassword(email: string): Promise<void> {
    try {
      await httpClient.post(this.AUTH_ENDPOINTS.FORGOT_PASSWORD, { email });
    } catch (error: any) {
      console.error('Forgot password request failed:', error);
      throw new Error(error.response?.data?.message || 'Failed to send reset email');
    }
  }

  /**
   * Reset password with token
   */
  static async resetPassword(
    token: string,
    newPassword: string
  ): Promise<void> {
    try {
      await httpClient.post(this.AUTH_ENDPOINTS.RESET_PASSWORD, {
        token,
        password: newPassword,
      });
    } catch (error: any) {
      console.error('Password reset failed:', error);
      throw new Error(error.response?.data?.message || 'Password reset failed');
    }
  }

  /**
   * Verify email with token
   */
  static async verifyEmail(token: string): Promise<void> {
    try {
      await httpClient.post(this.AUTH_ENDPOINTS.VERIFY_EMAIL, { token });
    } catch (error: any) {
      console.error('Email verification failed:', error);
      throw new Error(error.response?.data?.message || 'Email verification failed');
    }
  }

  /**
   * Check if user is authenticated by validating stored token
   */
  static async isAuthenticated(): Promise<boolean> {
    try {
      const token = await KeychainService.getAuthToken();
      
      if (!token) {
        return false;
      }

      // Validate token by making a profile request
      await this.getProfile(token);
      return true;
    } catch (error) {
      console.error('Authentication check failed:', error);
      return false;
    }
  }

  /**
   * Get stored authentication token
   */
  static async getStoredToken(): Promise<string | null> {
    return await KeychainService.getAuthToken();
  }

  /**
   * Clear all stored authentication data
   */
  static async clearStoredTokens(): Promise<void> {
    try {
      await Promise.all([
        KeychainService.removeAuthToken(),
        KeychainService.removeRefreshToken(),
        KeychainService.clearCredentials(),
      ]);
    } catch (error) {
      console.error('Failed to clear stored tokens:', error);
    }
  }

  /**
   * Setup automatic token refresh
   */
  static setupTokenRefresh(onTokenRefresh: (newToken: string) => void): void {
    // In a real app, you might want to set up a timer or interceptor
    // to automatically refresh tokens before they expire
    console.log('Token refresh setup - implement based on your needs');
  }

  /**
   * Validate password strength
   */
  static validatePassword(password: string): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    
    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate email format
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}