import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import GlassAlert, { AlertType, AlertButton } from '../components/GlassAlert';
import { useTheme } from './ThemeContext';

export interface AlertConfig {
  title: string;
  message: string;
  type: AlertType;
  confirmText?: string;
  onConfirm?: () => void;
  buttons?: AlertButton[];
  theme?: 'light' | 'dark' | 'auto';
}

interface AlertContextData {
  showAlert: (config: AlertConfig) => void;
  hideAlert: () => void;
}

const AlertContext = createContext<AlertContextData>({} as AlertContextData);

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
};

export const AlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isDark } = useTheme();
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<AlertConfig>({
    title: '',
    message: '',
    type: 'info',
    theme: 'auto',
  });

  const showAlert = useCallback((newConfig: AlertConfig) => {
    setConfig(newConfig);
    setVisible(true);
  }, []);

  const hideAlert = useCallback(() => {
    setVisible(false);
  }, []);

  // Determine effective theme: if explicitly set in config, use that, else use app theme
  const effectiveTheme: 'light' | 'dark' = config.theme && config.theme !== 'auto'
    ? config.theme
    : (isDark ? 'dark' : 'light');

  return (
    <AlertContext.Provider value={{ showAlert, hideAlert }}>
      {children}
      <GlassAlert
        visible={visible}
        title={config.title}
        message={config.message}
        type={config.type}
        confirmText={config.confirmText}
        onConfirm={config.onConfirm}
        buttons={config.buttons}
        theme={effectiveTheme}
        onClose={hideAlert}
      />
    </AlertContext.Provider>
  );
};
