# Roam

### Android voice search and supplier checkout

Run `npx expo run:android` with an Android device or emulator to build the microphone module. If the device cannot reach Metro's host, set `EXPO_PUBLIC_ROAM_API_ORIGIN` to the reachable Expo Router server origin and reload the app. A stock Expo Go install does not include the microphone module.

Copy your key from the [SerpApi dashboard](https://serpapi.com/manage-api-key) to `SERPAPI_API_KEY` in the server's local `.env` or deployment environment. Restart the Expo server. Sign in, open Search, and choose a destination or describe your trip by typing or speaking. Roam shows the first page of Google Hotels vacation rentals for supported destinations. It checks dated seller offers before opening checkout. The seller confirms the final price and reservation. To link published Sanity content, set the property's `serpApiPropertyToken` to the `property_token` from the corresponding Google Hotels result.

Expo rental discovery for guests who know how they want their stay to feel.

## Run locally

Requires Node 24 and npm. Roam uses Expo SDK 59 beta. The npm override lets Clerk's current Expo package resolve with SDK 59 while its published peer range still ends at SDK 58. Verify native sign-in on a development build before release.

```sh
npm ci
npx expo start --web
```

Select **Skip** to browse the sample catalog without provider credentials. Search for a cabin, save a stay, and open **Ask about policies** to view sample source text. Accounts require Clerk configuration, and saved stays live on this device.

## Connect live services

Copy `.env.example` to `.env`. Use `npx clerk auth login` to sign in to the Clerk CLI. Configure email/password and email code verification in the Clerk instance, then enable the Google and Apple connections you intend to offer. Add the development web origin and the native `roam://oauth-callback` redirect as appropriate for the platform. Set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` in the Expo environment and `CLERK_SECRET_KEY` on the Expo server. Set `CLERK_AUTHORIZED_PARTIES` to the permitted origins for your deployment, comma separated.

Set up [Sanity Studio](studio/README.md) and configure the server-side dataset variables. A guest can continue to browse sample stays. A signed-in account loads live Sanity data, with a configuration error if the dataset is unavailable.

For native OAuth, use an Expo development build with the Roam scheme. For a hosted native build, set `EXPO_PUBLIC_ROAM_API_ORIGIN` to the HTTPS origin serving the Expo API routes. For local web development, leave it empty to use relative requests.

Enable Sanity Dataset Embeddings for the live catalog and set `GOOGLE_GENERATIVE_AI_API_KEY` on the server. Roam connects directly to Gemini through the AI SDK. `ROAM_GEMINI_MODEL` defaults to `gemini-flash-latest` and can be set to a specific model that supports structured output. Gemini chooses among code-defined options and reports low, medium, or high confidence. Search skips low-confidence soft intent, and policy answers show published text only for high-confidence source matches.

Try “quiet pet friendly cabin with a hot tub under $300 a night”. You can include a city, guest count, or a date range such as `2027-07-15 to 2027-07-18`. Remove an interpreted constraint by tapping its chip. The sample catalog applies the same constraints and ranks locally.

In the [Sanity Dashboard](https://www.sanity.io/manage), select the organization and open **Context → Knowledge bases → New knowledge base**. Creating a Knowledge Base requires the Administrator or Developer role on the organization. Build it from published Roam policy text, then create a dedicated Knowledge Base MCP endpoint and an organization API token with Context Viewer permissions. Set `SANITY_CONTEXT_ORGANIZATION_ID`, `SANITY_CONTEXT_ENDPOINT` (the endpoint name), and `SANITY_CONTEXT_TOKEN` in the server environment. Set `SANITY_CONTEXT_KNOWLEDGE_BASE_ID` if the endpoint requests a source ID. Keep the Knowledge Base synchronized with the published dataset so its cited passages can be matched to current policies. [Sanity Knowledge Base guide](https://www.sanity.io/docs/context/create-knowledge-base)

Set `EXPO_PUBLIC_POSTHOG_PROJECT_TOKEN` to your PostHog project token and set the regional host if needed. The app sends manual search, listing, and policy events. It uses the opaque Clerk ID for signed-in identification and sends neither guest input nor profile details.

```sh
npm run typecheck
npx expo lint
npx expo-doctor
npx expo export --platform web
```

The screen references are in `prompt-imgs/`. The app uses the supplied Plus Jakarta Sans fonts and illustrative Unsplash photos. The mockup photos are available only inside the reference images.

[Approved implementation plan](prompts/01-build-roam.md) · [Sample photography](assets/stays/SOURCES.md)
