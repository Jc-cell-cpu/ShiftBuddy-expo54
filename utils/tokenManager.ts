import { AppState, AppStateStatus } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { refreshAccessToken } from '@/api/refresh';

class TokenManager {
  private refreshTimer: NodeJS.Timeout | null = null;
  private appStateSubscription: any = null;

  async init() {
    this.appStateSubscription = AppState.addEventListener('change', this.handleAppStateChange);
    await this.scheduleTokenRefresh();
  }

  cleanup() {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
    }
  }

  private handleAppStateChange = async (nextAppState: AppStateStatus) => {
    if (nextAppState === 'active') {
      await this.checkAndRefreshToken();
    }
  };

  private async scheduleTokenRefresh() {
    const token = await SecureStore.getItemAsync('accessToken');
    if (!token) return;

    const tokenData = this.parseJWT(token);
    if (!tokenData?.exp) return;

    const now = Math.floor(Date.now() / 1000);
    const expiryTime = tokenData.exp;
    const timeUntilExpiry = expiryTime - now;
    
    const refreshTime = Math.max(0, timeUntilExpiry - 300);

    if (refreshTime > 0) {
      this.refreshTimer = setTimeout(async () => {
        await this.performTokenRefresh();
      }, refreshTime * 1000);
    }
  }

  private async checkAndRefreshToken() {
    const token = await SecureStore.getItemAsync('accessToken');
    if (!token) return;

    const tokenData = this.parseJWT(token);
    if (!tokenData?.exp) return;

    const now = Math.floor(Date.now() / 1000);
    const expiryTime = tokenData.exp;
    
    if (expiryTime - now < 300) {
      await this.performTokenRefresh();
    }
  }

  private async performTokenRefresh() {
    try {
      const newToken = await refreshAccessToken();
      if (newToken) {
        console.log('🔄 Token refreshed successfully');
        await this.scheduleTokenRefresh();
      }
    } catch (error) {
      console.error('❌ Token refresh failed:', error);
    }
  }

  private parseJWT(token: string) {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  }
}

export const tokenManager = new TokenManager();