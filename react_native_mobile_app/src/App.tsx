import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { NavigationContainer } from '@react-navigation/native';
import '@/utils/i18n';

import { store, persistor } from '@/redux/store';
import { AppNavigator } from '@/navigation/AppNavigator';
import { ThemeProvider } from '@/utils/theme/ThemeProvider';
import { NotificationService } from '@/services/notifications/PushNotificationService';
import { BiometricService } from '@/services/auth/BiometricService';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';

// Ignore specific warnings for cleaner development
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
  'VirtualizedLists should never be nested',
]);

const App: React.FC = () => {
  useEffect(() => {
    // Initialize services
    const initializeApp = async () => {
      try {
        // Initialize notifications
        await NotificationService.initialize();
        
        // Check biometric availability
        const biometricAvailable = await BiometricService.isAvailable();
        console.log('Biometric authentication available:', biometricAvailable);
        
        // Request necessary permissions
        await NotificationService.requestPermissions();
      } catch (error) {
        console.error('Failed to initialize app:', error);
      }
    };

    initializeApp();
  }, []);

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <Provider store={store}>
            <PersistGate loading={<LoadingSpinner />} persistor={persistor}>
              <ThemeProvider>
                <NavigationContainer>
                  <StatusBar barStyle="default" />
                  <AppNavigator />
                </NavigationContainer>
              </ThemeProvider>
            </PersistGate>
          </Provider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
};

export default App;