import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuthStore } from '@/store/authStore';
import { useSubscriptionStore } from '@/store/subscriptionStore';
import { theme } from '@/constants/theme';

// Auth Screens
import OnboardingScreen from '@/screens/OnboardingScreen';
import LoginScreen from '@/screens/LoginScreen';

// Admin Screens
import AdminLoginScreen from '@/screens/AdminLoginScreen';
import AdminDashboardScreen from '@/screens/AdminDashboardScreen';

// Main Tab Screens
import DashboardScreen from '@/screens/DashboardScreen';
import PlatformsScreen from '@/screens/PlatformsScreen';
import ContentScreen from '@/screens/ContentScreen';
import AnalyticsScreen from '@/screens/AnalyticsScreen';
import SettingsScreen from '@/screens/SettingsScreen';

// Stack Screens
import WebsiteAnalysisScreen from '@/screens/WebsiteAnalysisScreen';
import PlatformDetailScreen from '@/screens/PlatformDetailScreen';
import GenerateContentScreen from '@/screens/GenerateContentScreen';
import PostEditorScreen from '@/screens/PostEditorScreen';
import AutopilotConfigScreen from '@/screens/AutopilotConfigScreen';
import NotificationScreen from '@/screens/NotificationScreen';
import SubscriptionScreen from '@/screens/SubscriptionScreen';
import PromoCodeScreen from '@/screens/PromoCodeScreen';
import ReferralScreen from '@/screens/ReferralScreen';
import AIFeaturesScreen from '@/screens/AIFeaturesScreen';
import SupportScreen from '@/screens/SupportScreen';
import MagicSettingsScreen from '@/screens/MagicSettingsScreen';
import TrendRadarScreen from '@/screens/TrendRadarScreen';
import MagicRemixScreen from '@/screens/MagicRemixScreen';
import AchievementsScreen from '@/screens/AchievementsScreen';

export type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  AdminLogin: undefined;
  AdminDashboard: undefined;
  MainTabs: undefined;
  WebsiteAnalysis: undefined;
  PlatformDetail: { platformId: string };
  GenerateContent: { platformIds?: string[] };
  PostEditor: { postId: string; batchId?: string };
  AutopilotConfig: undefined;
  Notifications: undefined;
  Subscription: { source?: string };
  PromoCode: undefined;
  Referral: undefined;
  AIFeatures: undefined;
  Support: undefined;
  MagicSettings: undefined;
  TrendRadar: undefined;
  MagicRemix: undefined;
  Achievements: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Platforms: undefined;
  Content: undefined;
  Analytics: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';

          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'grid' : 'grid-outline';
              break;
            case 'Platforms':
              iconName = focused ? 'share-social' : 'share-social-outline';
              break;
            case 'Content':
              iconName = focused ? 'create' : 'create-outline';
              break;
            case 'Analytics':
              iconName = focused ? 'stats-chart' : 'stats-chart-outline';
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          paddingBottom: 4,
          paddingTop: 4,
        },
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.text,
        headerTitleStyle: {
          fontWeight: '700',
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Q-Empire' }} />
      <Tab.Screen name="Platforms" component={PlatformsScreen} options={{ title: 'Platforms' }} />
      <Tab.Screen name="Content" component={ContentScreen} options={{ title: 'Content' }} />
      <Tab.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'Analytics' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const { isAuthenticated, hasCompletedOnboarding, isAdmin } = useAuthStore();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        {/* Admin Routes - Always Available */}
        <Stack.Screen 
          name="AdminLogin" 
          component={AdminLoginScreen}
          options={{ title: 'Admin Portal', headerShown: true }}
        />
        <Stack.Screen 
          name="AdminDashboard" 
          component={AdminDashboardScreen}
          options={{ title: 'Admin Control', headerShown: true }}
        />

        {!isAuthenticated ? (
          <>
            {!hasCompletedOnboarding && (
              <Stack.Screen 
                name="Onboarding" 
                component={OnboardingScreen}
                options={{ headerShown: false }}
              />
            )}
            <Stack.Screen 
              name="Login" 
              component={LoginScreen}
              options={{ headerShown: false }}
            />
          </>
        ) : (
          <>
            <Stack.Screen 
              name="MainTabs" 
              component={MainTabNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen 
              name="WebsiteAnalysis" 
              component={WebsiteAnalysisScreen}
              options={{ title: 'Analyze Website' }}
            />
            <Stack.Screen 
              name="PlatformDetail" 
              component={PlatformDetailScreen}
              options={{ title: 'Platform Details' }}
            />
            <Stack.Screen 
              name="GenerateContent" 
              component={GenerateContentScreen}
              options={{ title: 'Generate Content' }}
            />
            <Stack.Screen 
              name="PostEditor" 
              component={PostEditorScreen}
              options={{ title: 'Edit Post' }}
            />
            <Stack.Screen 
              name="AutopilotConfig" 
              component={AutopilotConfigScreen}
              options={{ title: 'Autopilot Settings' }}
            />
            <Stack.Screen 
              name="Notifications" 
              component={NotificationScreen}
              options={{ title: 'Notifications' }}
            />
            <Stack.Screen 
              name="Subscription" 
              component={SubscriptionScreen}
              options={{ title: 'Subscription' }}
            />
            <Stack.Screen 
              name="PromoCode" 
              component={PromoCodeScreen}
              options={{ title: 'Promo Code' }}
            />
            <Stack.Screen 
              name="Referral" 
              component={ReferralScreen}
              options={{ title: 'Referrals' }}
            />
            <Stack.Screen 
              name="AIFeatures" 
              component={AIFeaturesScreen}
              options={{ title: 'AI Features' }}
            />
            <Stack.Screen 
              name="Support" 
              component={SupportScreen}
              options={{ title: 'Support' }}
            />
            <Stack.Screen 
              name="MagicSettings" 
              component={MagicSettingsScreen}
              options={{ title: 'Magic Settings' }}
            />
            <Stack.Screen 
              name="TrendRadar" 
              component={TrendRadarScreen}
              options={{ title: 'Trend Radar' }}
            />
            <Stack.Screen 
              name="MagicRemix" 
              component={MagicRemixScreen}
              options={{ title: 'Magic Remix' }}
            />
            <Stack.Screen 
              name="Achievements" 
              component={AchievementsScreen}
              options={{ title: 'Achievements' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
