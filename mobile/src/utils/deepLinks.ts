import * as Linking from 'expo-linking';


const prefix = 'qempire://';

export const linking = {
  prefixes: [prefix, 'https://qempireai.com'],
  config: {
    screens: {
      Onboarding: 'onboarding',
      Login: 'login',
      MainTabs: {
        screens: {
          Dashboard: 'dashboard',
          Platforms: 'platforms',
          Content: 'content',
          Analytics: 'analytics',
          Settings: 'settings',
        },
      },
      WebsiteAnalysis: 'analyze',
      PlatformDetail: 'platform/:platformId',
      GenerateContent: 'generate',
      PostEditor: 'edit/:postId',
      AutopilotConfig: 'autopilot',
      Notifications: 'notifications',
      Subscription: 'subscription',
      PromoCode: 'promo',
      Referral: 'referral/:code',
      AIFeatures: 'ai',
      Support: 'support',
    },
  },
};

export type DeepLinkIntent =
  | { type: 'promo'; code?: string }
  | { type: 'referral'; code?: string }
  | { type: 'unknown'; path: string | null };

/**
 * Parse a deep link URL into a typed intent. Pure and unit tested —
 * previously the handler only console.logged the codes, so promo and
 * referral links were silently dropped.
 */
export function parseDeepLink(url: string): DeepLinkIntent {
  const { path, queryParams } = Linking.parse(url);
  const code =
    typeof queryParams?.code === 'string' ? queryParams.code : undefined;

  if (path?.includes('promo')) {
    return { type: 'promo', code };
  }
  if (path?.includes('referral')) {
    // Referral links may carry the code as the last path segment
    // (qempire://referral/ABC123) instead of a query param.
    const segment = path.split('/').filter(Boolean).pop();
    return { type: 'referral', code: code ?? (segment !== 'referral' ? segment : undefined) };
  }
  return { type: 'unknown', path: path ?? null };
}

export interface DeepLinkHandlers {
  onPromoCode?: (code: string) => void;
  onReferralCode?: (code: string) => void;
}

/**
 * Initialize deep link handling. Returns an unsubscribe function so
 * callers can remove the listener on unmount (previously leaked).
 */
export async function initializeDeepLinks(handlers: DeepLinkHandlers = {}) {
  const handleDeepLink = (url: string) => {
    const intent = parseDeepLink(url);
    if (intent.type === 'promo' && intent.code) {
      handlers.onPromoCode?.(intent.code);
    }
    if (intent.type === 'referral' && intent.code) {
      handlers.onReferralCode?.(intent.code);
    }
  };

  // Handle initial URL
  const initialUrl = await Linking.getInitialURL();
  if (initialUrl) {
    handleDeepLink(initialUrl);
  }

  // Listen for incoming links
  const subscription = Linking.addEventListener('url', (event) => {
    handleDeepLink(event.url);
  });

  return () => subscription.remove();
}
