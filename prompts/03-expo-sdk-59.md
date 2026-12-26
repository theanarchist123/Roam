# 03 · Expo SDK 59

Status: done

## Goal

Upgrade Roam to Expo SDK 59 and verify that the sample app, server API, and Android bundle continue to work.

## Decisions

- Install Expo 59.0.x from the beta line currently published under npm's `next` tag and use Expo's installer to align React Native, Expo Router, and the Expo modules. Keep native projects generated.
- Keep Clerk as the authentication provider. The latest stable and canary Clerk Expo releases declare Expo SDK support below 59. Use a targeted npm compatibility override if npm can resolve it cleanly. If it cannot, document the smallest reproducible exception and validate the resulting package tree. Treat native Clerk compatibility as unverified until exercised with real credentials on a development build.
- Keep the existing Sanity, Gemini, analytics, and sample catalog behavior.

## Out of scope

Replacing Clerk, changing provider or dataset configuration, and building new product features.

## Steps

### 1. Update the SDK and dependency lock

Review the versioned Expo docs and release notes. Upgrade the project and align dependencies with `expo install --fix`. Resolve Clerk's declared peer range with the narrowest reproducible change and check for other conflicts. Fix any source or config breakage required by the SDK migration.

### 2. Verify and publish

Run TypeScript, Expo lint, Expo Doctor, a server web export, and an Android bundle export. Exercise the sample browser flow and check unauthorized API responses. Test Clerk authentication where credentials and a native development build are available. Document any compatibility exception or unverified platform, then push the verified changes to Roam `main`.

## Verification

- Confirm the installed Expo, React Native, and Router versions match SDK 59 requirements.
- Confirm onboarding, navigation, local demo search and saves, source quotes, and API route protections.
- Record whether Clerk and the iOS runtime could be verified.

## AGENTS.md updates

Record SDK 59 and the purpose and removal condition for any temporary Clerk compatibility override.

## Result

- Locked Expo 59.0.7, React Native 0.89.1, Expo Router 59.0.7, and React Native Web 0.22.0. `expo install --fix` confirmed alignment. The npm override is scoped to Clerk's Expo peer and resolves against the app's Expo version.
- TypeScript, Expo lint, Expo Doctor (20 of 20), server web export, and the Android JavaScript bundle passed in Ubuntu. Chrome passed the demo browser flow on the exported build, including onboarding, search price boundaries, gallery navigation, saved stays after reload, and policy quotes. All three exported API routes returned HTTP 401 without a session.
- Native runtime checks and live Clerk sign-in remain unverified. The local environment file had no provider credentials at verification time.
