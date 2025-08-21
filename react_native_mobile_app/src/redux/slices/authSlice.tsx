import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { AuthService } from '@/services/auth/AuthService';
import { BiometricService } from '@/services/auth/BiometricService';
import { KeychainService } from '@/services/auth/KeychainService';
import { User, LoginCredentials, RegisterCredentials, AuthState } from '@/types/auth';

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  biometricEnabled: false,
  onboardingCompleted: false,
  lastLoginMethod: null,
};

// Async thunks
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials: LoginCredentials, { rejectWithValue }) => {
    try {
      const response = await AuthService.login(credentials);
      
      // Store credentials securely for biometric login
      if (response.token) {
        await KeychainService.setCredentials(credentials.email, credentials.password);
      }
      
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Login failed');
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (credentials: RegisterCredentials, { rejectWithValue }) => {
    try {
      const response = await AuthService.register(credentials);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Registration failed');
    }
  }
);

export const biometricLogin = createAsyncThunk(
  'auth/biometricLogin',
  async (_, { rejectWithValue }) => {
    try {
      // Check if biometric is available
      const isAvailable = await BiometricService.isAvailable();
      if (!isAvailable) {
        throw new Error('Biometric authentication not available');
      }

      // Authenticate with biometrics
      const authenticated = await BiometricService.authenticate(
        'Please authenticate to access your account'
      );
      
      if (!authenticated) {
        throw new Error('Biometric authentication failed');
      }

      // Get stored credentials
      const credentials = await KeychainService.getCredentials();
      if (!credentials) {
        throw new Error('No stored credentials found');
      }

      // Login with stored credentials
      const response = await AuthService.login({
        email: credentials.username,
        password: credentials.password,
      });

      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Biometric login failed');
    }
  }
);

export const refreshToken = createAsyncThunk(
  'auth/refreshToken',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState() as { auth: AuthState };
      if (!auth.token) {
        throw new Error('No token available');
      }

      const response = await AuthService.refreshToken(auth.token);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Token refresh failed');
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { getState }) => {
    try {
      const { auth } = getState() as { auth: AuthState };
      
      if (auth.token) {
        await AuthService.logout(auth.token);
      }
      
      // Clear stored credentials
      await KeychainService.clearCredentials();
      
      return null;
    } catch (error) {
      console.warn('Logout error:', error);
      // Continue with logout even if API call fails
      return null;
    }
  }
);

export const enableBiometric = createAsyncThunk(
  'auth/enableBiometric',
  async (_, { rejectWithValue }) => {
    try {
      const isAvailable = await BiometricService.isAvailable();
      if (!isAvailable) {
        throw new Error('Biometric authentication not available on this device');
      }

      const authenticated = await BiometricService.authenticate(
        'Please authenticate to enable biometric login'
      );

      if (!authenticated) {
        throw new Error('Biometric authentication failed');
      }

      return true;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to enable biometric authentication');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setOnboardingCompleted: (state) => {
      state.onboardingCompleted = true;
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    disableBiometric: (state) => {
      state.biometricEnabled = false;
    },
    resetAuth: () => initialState,
  },
  extraReducers: (builder) => {
    // Login User
    builder
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.lastLoginMethod = 'email';
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.error = action.payload as string;
      });

    // Register User
    builder
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Biometric Login
    builder
      .addCase(biometricLogin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(biometricLogin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.lastLoginMethod = 'biometric';
        state.error = null;
      })
      .addCase(biometricLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Refresh Token
    builder
      .addCase(refreshToken.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(refreshToken.rejected, (state) => {
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
      });

    // Logout
    builder
      .addCase(logout.fulfilled, (state) => {
        return { ...initialState, onboardingCompleted: state.onboardingCompleted };
      });

    // Enable Biometric
    builder
      .addCase(enableBiometric.fulfilled, (state) => {
        state.biometricEnabled = true;
      })
      .addCase(enableBiometric.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  clearError,
  setOnboardingCompleted,
  updateUser,
  disableBiometric,
  resetAuth,
} = authSlice.actions;

export default authSlice.reducer;