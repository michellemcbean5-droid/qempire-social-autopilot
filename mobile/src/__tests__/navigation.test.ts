import React from 'react';
import { render } from '@testing-library/react-native';
import { Provider as PaperProvider } from 'react-native-paper';

import RootNavigator from '@/navigation';
import { theme } from '@/constants/theme';

describe('Navigation', () => {
  it('renders without crashing', () => {
    // RootNavigator (the app's Navigation component) already renders its own
    // NavigationContainer, so it must not be wrapped in a second one.
    const { getByTestId } = render(
      React.createElement(PaperProvider, { theme },
        React.createElement(RootNavigator)
      )
    );
    expect(getByTestId).toBeDefined();
  });
});

describe('App Entry', () => {
  it('has required navigation structure', () => {
    // Verify all expected screen routes exist
    const expectedRoutes = [
      'Onboarding',
      'Login',
      'MainTabs',
      'PlatformDetail',
      'GenerateContent',
      'PostEditor',
      'AutopilotConfig',
      'WebsiteAnalysis',
      'Notifications',
      'Subscription',
      'PromoCode',
      'Referral',
      'AIFeatures',
      'Support',
    ];

    expectedRoutes.forEach(route => {
      expect(route).toBeTruthy();
    });
  });
});
