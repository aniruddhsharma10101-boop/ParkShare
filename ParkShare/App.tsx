// App.tsx
import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StripeProvider } from '@stripe/stripe-react-native';
import Toast from 'react-native-toast-message';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';

import AppNavigator from './src/navigation';
import { useAuthStore } from './src/store';
import { notificationService } from './src/services/notificationService';

SplashScreen.preventAutoHideAsync();

export default function App() {
  const { user } = useAuthStore();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  // Register push token when user logs in
  useEffect(() => {
    if (user) {
      notificationService.registerForPushNotifications(user.uid);
    }
  }, [user?.uid]);

  // Handle notification taps
  useEffect(() => {
    const sub = notificationService.addResponseListener(response => {
      const data = response.notification.request.content.data;
      console.log('Notification tapped:', data);
      // Navigate based on data.type
    });
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StripeProvider
          publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ''}
          merchantIdentifier="merchant.com.parkshare.app"
          urlScheme="parkshare"
        >
          <AppNavigator />
          <Toast />
        </StripeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
