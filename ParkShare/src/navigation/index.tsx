// src/navigation/index.tsx
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { onAuthStateChanged } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, View } from 'react-native';

import { auth } from '../services/firebase';
import { authService } from '../services/authService';
import { useAuthStore, useUIStore } from '../store';
import { COLORS } from '../constants';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

// Main Screens
import MapSearchScreen from '../screens/main/MapSearchScreen';
import BookingsScreen from '../screens/main/BookingsScreen';
import AddListingScreen from '../screens/main/AddListingScreen';
import MessagesScreen from '../screens/main/MessagesScreen';
import ProfileScreen from '../screens/main/ProfileScreen';

// Detail Screens
import SpaceDetailScreen from '../screens/details/SpaceDetailScreen';
import BookingFlowScreen from '../screens/details/BookingFlowScreen';
import BookingDetailScreen from '../screens/details/BookingDetailScreen';
import EditListingScreen from '../screens/details/EditListingScreen';
import ChatScreen from '../screens/details/ChatScreen';
import ReviewScreen from '../screens/details/ReviewScreen';
import PaymentMethodsScreen from '../screens/details/PaymentMethodsScreen';
import SettingsScreen from '../screens/details/SettingsScreen';

import {
  RootStackParamList, AuthStackParamList,
  MainTabParamList, MainStackParamList,
} from '../types';

const RootStack = createStackNavigator<RootStackParamList>();
const AuthStack = createStackNavigator<AuthStackParamList>();
const MainStack = createStackNavigator<MainStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
      <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </AuthStack.Navigator>
  );
}

function MainTabs() {
  const { unreadMessageCount } = useUIStore();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          paddingBottom: 8,
          height: 60,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, [string, string]> = {
            MapSearch: ['map', 'map-outline'],
            Bookings: ['calendar', 'calendar-outline'],
            AddListing: ['add-circle', 'add-circle-outline'],
            Messages: ['chatbubbles', 'chatbubbles-outline'],
            Profile: ['person', 'person-outline'],
          };
          const [active, inactive] = icons[route.name] || ['help', 'help'];
          return (
            <Ionicons
              name={(focused ? active : inactive) as any}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="MapSearch" component={MapSearchScreen} options={{ title: 'Explore' }} />
      <Tab.Screen name="Bookings" component={BookingsScreen} options={{ title: 'Bookings' }} />
      <Tab.Screen name="AddListing" component={AddListingScreen} options={{ title: 'Host' }} />
      <Tab.Screen
        name="Messages"
        component={MessagesScreen}
        options={{
          title: 'Messages',
          tabBarBadge: unreadMessageCount > 0 ? unreadMessageCount : undefined,
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function MainNavigator() {
  return (
    <MainStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <MainStack.Screen name="HomeTabs" component={MainTabs} options={{ headerShown: false }} />
      <MainStack.Screen name="SpaceDetail" component={SpaceDetailScreen} options={{ title: 'Parking Details' }} />
      <MainStack.Screen name="BookingFlow" component={BookingFlowScreen} options={{ title: 'Book Space' }} />
      <MainStack.Screen name="BookingDetail" component={BookingDetailScreen} options={{ title: 'Booking Details' }} />
      <MainStack.Screen name="EditListing" component={EditListingScreen} options={{ title: 'Edit Listing' }} />
      <MainStack.Screen name="Chat" component={ChatScreen} options={({ route }) => ({ title: (route.params as any).otherUserName })} />
      <MainStack.Screen name="ReviewScreen" component={ReviewScreen} options={{ title: 'Leave a Review' }} />
      <MainStack.Screen name="PaymentMethods" component={PaymentMethodsScreen} options={{ title: 'Payment Methods' }} />
      <MainStack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
    </MainStack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, isLoading, setUser, setLoading } = useAuthStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userProfile = await authService.getUserProfile(firebaseUser.uid);
        setUser(userProfile);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <RootStack.Screen name="Main" component={MainNavigator} />
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
