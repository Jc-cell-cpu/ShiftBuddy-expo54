import React, { useEffect, useState } from 'react';
import BeautifulAlert from './BeautifulAlert';
import { globalAlert } from '@/utils/globalAlert';

interface GlobalAlertProviderProps {
  children: React.ReactNode;
}

export const GlobalAlertProvider: React.FC<GlobalAlertProviderProps> = ({ children }) => {
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info' as 'error' | 'success' | 'warning' | 'info',
    onClose: undefined as (() => void) | undefined,
  });

  useEffect(() => {
    globalAlert.setAlertCallback(setAlertConfig);
  }, []);

  const handleClose = () => {
    if (alertConfig.onClose) {
      alertConfig.onClose();
    }
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  return (
    <>
      {children}
      <BeautifulAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={handleClose}
      />
    </>
  );
};