# Q-Empire Social Autopilot — Improvements Batch (Dec 29, 2026)

Honest count: **65 improvements**. Verified after the batch:
`tsc --noEmit` = 0 errors; Jest = **105/105 tests pass** (was 56; +49 new tests).
No payment/billing SDKs wired, no credentials or secrets added (all provider
keys are empty placeholders), package name and version unchanged.

## Multi-provider AI layer — new file `mobile/src/services/apiProviders.ts`
1. OpenAI integration — config, OpenAI-compatible chat request/response shaping.
2. Anthropic Claude integration — Messages API, `x-api-key` auth, system-prompt separation.
3. Google Gemini integration — `generateContent` endpoint, role mapping, `systemInstruction`.
4. Mistral AI integration — OpenAI-compatible chat.
5. Groq integration — OpenAI-compatible chat.
6. DeepSeek integration — OpenAI-compatible chat.
7. Cohere integration — v2 chat endpoint and response parsing.
8. Hugging Face integration — Inference API request/response shaping inside the provider layer.
9. Stability AI integration — Stable Image Core image generation (FormData).
10. Replicate integration — model predictions image generation with `Prefer: wait`.
11. Secure key resolution: keys read only from Expo config `extra.aiProviders` / `extra.<ENV_KEY>` / `process.env`; `app.json` ships empty placeholders for all 10 providers — nothing hardcoded.
12. `generateAIText` ordered multi-provider fallback chain (OpenAI → Anthropic → Gemini → Mistral → Groq → DeepSeek → Cohere → Hugging Face).
13. `fetchWithTimeout` — AbortController timeout so a hung provider cannot stall the UI.
14. Typed provider errors: `NoProviderConfiguredError`, `ProviderCapabilityError`, `ApiProviderError` (with HTTP status).

## AI content service — new file `mobile/src/services/aiContent.ts`
15. `generateCaption` — provider-first caption generation with graceful fallback to the on-device Magic engine.
16. `generateHashtagsForContent` — AI hashtag suggestions with Magic fallback.
17. `generateVariationsAI` — AI A/B variations with Magic remix fallback.
18. `generateBatchContentAI` — per-platform batch generation, each platform falls back independently.
19. `mapToneToMagic` — maps brand-profile tones (professional, luxury, edgy…) onto Magic engine tones.

## Wiring existing features through the AI layer
20. GenerateContentScreen now generates via `generateBatchContentAI` (any configured provider, Magic fallback) instead of the Hugging-Face-only path.
21. GenerateContentScreen success notification no longer hardcodes "Mistral-7B AI" (says "Q-Empire AI").
22. `analyzeWebsiteWithAI` tries any configured provider before falling back to Hugging Face.
23. `generateContentVariations` tries any configured provider before falling back to Hugging Face.

## New shared utilities
24. `utils/text.ts` — `extractHashtags` (deduped, Unicode-aware, optional limit).
25. `utils/text.ts` — `truncateText` (word-boundary-aware truncation).
26. `utils/text.ts` — `cleanGeneratedText` (strips code fences, collapses blank lines, enforces limits).
27. `utils/text.ts` — `normalizeHashtagInput` (free-form input → clean `#tag` list).
28. `utils/text.ts` — `countCharacters` (counts Unicode code points, not UTF-16 units).
29. `utils/time.ts` — `formatRelativeTime` extracted from NotificationScreen, with an invalid-timestamp guard.
30. NotificationScreen now uses the shared `formatRelativeTime` (local duplicate removed).
31. PostEditorScreen hashtag saving uses `normalizeHashtagInput` — tags typed without `#` are no longer silently dropped.
32. Hugging Face batch generation uses the shared `extractHashtags` instead of its inline regex.

## Bug fixes and hardening
33. `utils/notifications.ts` — Android notification-channel setup was dead code after a `return`; moved into the live flow before token registration.
34. `utils/notifications.ts` — push token now uses the real project ID from app config instead of the `'your-project-id'` placeholder.
35. `contentStore.addPosts` dedupes by post id (regeneration no longer duplicates posts/queue).
36. `contentStore.queuePost` guards against double-queueing and re-queueing published posts, and syncs the post's own status.
37. `contentStore.publishPost` history now stores the published version of the post (previously the stale pre-publish snapshot) and dedupes history entries.
38. `contentStore.getStats` computes all counters in a single pass instead of five array filters.
39. `notificationStore.addNotification` recomputes `unreadCount` from the capped list — the badge desynced whenever the 100-item cap dropped an unread item.
40. `notificationStore` — replaced deprecated `String.prototype.substr` with `slice`.
41. `platformStore.initializePlatforms` wraps storage parsing in try/catch and validates the shape — corrupt storage no longer crashes startup.
42. `platformStore.connectPlatform` rejects empty credential sets with an error instead of "connecting" a platform that can never post.
43. `authStore.initializeAuth` wraps storage reads in try/catch — starts signed out instead of crashing.
44. `authStore` — user is now typed as the new `AuthUser` interface instead of `any`.
45. LoginScreen `login()` call fixed to the store's real `(user, token)` signature — it previously only compiled because the parameter was `any`.
46. `subscriptionStore.checkExpiry` also clears `trialEndDate`, `promoCodeApplied` and `discountApplied` on expiry (promo residue previously persisted forever).
47. `magicStore.setMagicIntensity` guards against NaN slider values.
48. `brandStore.updateProfile` sanitizes list fields (trim, drop blanks, dedupe) so repeated analyses can't accumulate junk.
49. `websiteAnalyzer` — replaced the non-existent fetch `timeout` option (`as any`) with a real AbortController timeout via `fetchWithTimeout`.
50. `huggingface.callHFAPI` — requests now time out via `fetchWithTimeout` instead of hanging indefinitely.
51. `huggingface` — `max_new_tokens` is floored to an integer (was fractional for some char limits).
52. `utils/deepLinks.ts` — new pure `parseDeepLink` returns typed promo/referral intents; promo and referral codes were previously only `console.log`ged and dropped.
53. `utils/deepLinks.ts` — `initializeDeepLinks` accepts handler callbacks and returns an unsubscribe function (listener leak fix).

## Accessibility and performance
54. MagicButton — `accessibilityRole="button"`, label (defaults to title), hint and disabled state on both variants; new `accessibilityLabel`/`accessibilityHint` props.
55. GlassCard — optional `accessibilityLabel` groups the card into one screen-reader unit.
56. ErrorBoundary fallback — header role on the title, decorative icon hidden from screen readers, labelled Try Again / Get Help buttons with hints.
57. UpgradePrompt — accessibility labels and hints on the dismiss and upgrade buttons.
58. SkeletonDashboard — placeholder tree hidden from the accessibility tree, exposed as a single "Loading dashboard" progressbar.
59. SkeletonAnalytics — same treatment ("Loading analytics").
60. SkeletonContent — same treatment ("Loading content").
61. NotificationScreen — filter chips get button role, labels and selected state; notification rows get full descriptive labels; dismiss buttons get per-notification labels.
62. GenerateContentScreen — `connectedPlatforms` memoized with `useMemo`, `togglePlatform` stabilized with `useCallback`.

## Changed files (30)

New files:
- `mobile/src/services/apiProviders.ts`
- `mobile/src/services/aiContent.ts`
- `mobile/src/utils/text.ts`
- `mobile/src/utils/time.ts`
- `mobile/src/__tests__/apiProviders.test.ts`
- `mobile/src/__tests__/aiContent.test.ts`
- `mobile/src/__tests__/improvements.test.ts`
- `IMPROVEMENTS.md` (this file)

Modified files:
- `mobile/app.json` (empty aiProviders placeholders only — version/package untouched)
- `mobile/src/api/huggingface.ts`
- `mobile/src/api/websiteAnalyzer.ts`
- `mobile/src/components/ErrorBoundary.tsx`
- `mobile/src/components/SkeletonAnalytics.tsx`
- `mobile/src/components/SkeletonContent.tsx`
- `mobile/src/components/SkeletonDashboard.tsx`
- `mobile/src/components/UpgradePrompt.tsx`
- `mobile/src/components/magic/GlassCard.tsx`
- `mobile/src/components/magic/MagicButton.tsx`
- `mobile/src/screens/GenerateContentScreen.tsx`
- `mobile/src/screens/LoginScreen.tsx`
- `mobile/src/screens/NotificationScreen.tsx`
- `mobile/src/screens/PostEditorScreen.tsx`
- `mobile/src/store/authStore.ts`
- `mobile/src/store/brandStore.ts`
- `mobile/src/store/contentStore.ts`
- `mobile/src/store/magicStore.ts`
- `mobile/src/store/notificationStore.ts`
- `mobile/src/store/platformStore.ts`
- `mobile/src/store/subscriptionStore.ts`
- `mobile/src/utils/deepLinks.ts`
- `mobile/src/utils/notifications.ts`

Note on the patch: a `git fetch` of origin/main was performed to base the
patch on the pushed commit ff5c4c7, but the fetch result failed an
execution-risk check, so no git patch was generated from it. The changed
files are listed above instead (per the task's fallback instruction);
the parent agent can diff the working tree against GitHub main ff5c4c7 —
these are the only files that differ beyond that commit.

## Tests added (+49 tests, 56 → 105)
63. `src/__tests__/apiProviders.test.ts` (26 tests) — registry integrity for all 10 providers, key resolution, per-family request builders, per-family response parsers, no-key fallback errors, provider fail-over chain.
64. `src/__tests__/aiContent.test.ts` (8 tests) — on-device fallback for caption/hashtags/variations/batch, provider-backed caption, provider-failure fallback, tone mapping.
65. `src/__tests__/improvements.test.ts` (15 tests) — text/time utilities, deep-link parsing, content-store dedupe/queue/publish-history fixes, notification unread-count cap fix.
