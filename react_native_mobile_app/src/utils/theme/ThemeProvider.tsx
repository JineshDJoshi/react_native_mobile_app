import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import { Theme } from '@/types';

const lightTheme: Theme = {
  colors: {
    primary: '#007AFF',
    secondary: '#5856D6',
    background: '#FFFFFF',
    surface: '#F8F9FA',
    text: '#1C1C1E',
    textSecondary: '#8E8E93',
    border: '#E5E5EA',
    error: '#FF3B30',
    warning: '#FF9500',
    success: '#34C759',
    info: '#5AC8FA',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  typography: {
    h1: { fontSize: 32, fontWeight: '700', lineHeight: 38 },
    h2: { fontSize: 24, fontWeight: '600', lineHeight: 30 },
    h3: { fontSize: 20, fontWeight: '600', lineHeight: 26 },
    body1: { fontSize: 16, fontWeight: '400', lineHeight: 22 },
    body2: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
  },
  borderRadius: 12,
  shadows: {
    small: '0px 1px 2px rgba(0, 0, 0, 0.1)',
    medium: '0px 2px 4px rgba(0, 0, 0, 0.1)',
    large: '0px 4px 8px rgba(0, 0, 0, 0.15)',
  },
};

const darkTheme: Theme = {
  colors: {
    primary: '#0A84FF',
    secondary: '#5E5CE6',
    background: '#000000',
    surface: '#1C1C1E',
    text: '#FFFFFF',
    textSecondary: '#8E8E93',
    border: '#38383A',
    error: '#FF453A',
    warning: '#FF9F0A',
    success: '#32D74B',
    info: '#64D2FF',
  },
  spacing: lightTheme.spacing,
  typography: lightTheme.typography,
  borderRadius: lightTheme.borderRadius,
  shadows: {
    small: '0px 1px 2px rgba(255, 255, 255, 0.1)',
    medium: '0px 2px 4px rgba(255, 255, 255, 0.1)',
    large: '0px 4px 8px rgba(255, 255, 255, 0.15)',
  },
};

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: lightTheme,
  isDark: false,
  toggleTheme: () => {},
});

interface Props {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<Props> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const settings = useSelector((state: RootState) => state.settings.settings);
  
  const [currentTheme, setCurrentTheme] = useState<Theme>(lightTheme);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const getTheme = () => {
      switch (settings.theme) {
        case 'light':
          return { theme: lightTheme, isDark: false };
        case 'dark':
          return { theme: darkTheme, isDark: true };
        case 'system':
        default:
          const systemIsDark = systemColorScheme === 'dark';
          return {
            theme: systemIsDark ? darkTheme : lightTheme,
            isDark: systemIsDark,
          };
      }
    };

    const { theme, isDark: themeIsDark } = getTheme();
    setCurrentTheme(theme);
    setIsDark(themeIsDark);
  }, [settings.theme, systemColorScheme]);

  const toggleTheme = () => {
    // This would typically dispatch an action to update settings
    console.log('Toggle theme - implement settings update');
  };

  const contextValue: ThemeContextType = {
    theme: currentTheme,
    isDark,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};