# Q-Empire 2.0 — Google Play Store Release Checklist

This checklist takes the Magic Edition (v2.0.0) from repo to Play Store.

## ✅ Already done in this release
- [x] Version bumped to 2.0.0, `versionCode` 2 (`mobile/app.json`)
- [x] Missing `expo-linear-gradient` dependency fixed (was breaking fresh builds)
- [x] Deprecated storage permissions removed (Play policy compliance)
- [x] Unit tests for all new magic engines (`mobile/src/__tests__/magic.test.ts`)
- [x] EAS production profile builds a signed `.aab` (`mobile/eas.json`)

## 📋 Before you build
Run these on your own machine (sandbox cannot install packages):

```bash
cd mobile
npm install --legacy-peer-deps
npm run typecheck     # TypeScript must pass
npm run test:ci       # Jest suite must pass
```

If `expo-linear-gradient` version conflicts with your lockfile, run:
`npx expo install expo-linear-gradient`

## 🏗️ Build the release bundle
```bash
npm install -g eas-cli
eas login
eas build --platform android --profile production
```
Download the `.aab` from the link EAS prints.

## 📝 Google Play Console steps
1. Create the app in [Play Console](https://play.google.com/console) → "Create app".
2. **App content** (all required for review approval):
   - Privacy policy URL (required — host `docs/PRIVACY_POLICY.md` on your site or a GitHub Pages URL)
   - App access: "All functionality available to all users" (or list admin-only features)
   - Content rating questionnaire (complete for Social/Media category)
   - Target audience: 18+ (social posting tool)
   - Data safety form: declare data collected (email, content, usage — see PRIVACY_POLICY.md)
   - Ads declaration: yes/no based on ad SDKs enabled
3. **Store listing**:
   - App name: "Q-Empire Social Autopilot"
   - Short description (80 chars): "AI posts to 25 platforms for you on autopilot. Grow your empire while you sleep."
   - Full description: reuse the README highlights
   - Screenshots: at least 2 phone screenshots (Dashboard, Magic Settings, Trend Radar, Achievements)
   - Feature graphic: 1024×500
   - App icon: 512×512 (use `mobile/assets/icon.png` upscaled/cleaned)
4. **Production track** → Create release → upload the `.aab` → roll out.
   - First release requires review (typically a few days).
   - New accounts require 14-day closed testing with 20 testers before production access. Plan a closed testing track with your referral users.
5. Set up a **service account** for `eas submit` (optional automation) or upload manually.

## 🔐 Security (admin credentials)
- ✅ Hardcoded admin credentials removed from the code (they were publicly visible).
- The admin portal now reads credentials from `mobile/app.json` → `expo.extra` (`adminEmail` / `adminPassword`) at build time. If they are empty, the portal stays **locked** in that build.
- Before building for production: open `mobile/app.json`, set your real email + a strong password in `expo.extra`, build, then clear them back out so they are never committed. Or use EAS secrets with an `app.config.js`.
- Move any API keys to EAS secrets (`eas secret:create`), never in code.
