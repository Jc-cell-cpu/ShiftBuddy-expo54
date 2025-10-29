type AlertConfig = {
  visible: boolean;
  title: string;
  message: string;
  type: 'error' | 'success' | 'warning' | 'info';
  onClose?: () => void;
};

class GlobalAlertManager {
  private alertCallback: ((config: AlertConfig) => void) | null = null;

  setAlertCallback(callback: (config: AlertConfig) => void) {
    this.alertCallback = callback;
  }

  showAlert(title: string, message: string, type: 'error' | 'success' | 'warning' | 'info' = 'info', onClose?: () => void) {
    if (this.alertCallback) {
      this.alertCallback({
        visible: true,
        title,
        message,
        type,
        onClose,
      });
    }
  }
}

export const globalAlert = new GlobalAlertManager();