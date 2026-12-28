# Roam

Roam is an Expo vacation rental app. See [Starter-prompt.md](Starter-prompt.md) for product rules and [the approved build plan](prompts/01-build-roam.md) for phase verification.

## Commands

- `npx expo start` starts the app. `npx expo install` installs SDK compatible app dependencies.
- `npm run typecheck`, `npx expo lint`, and `npx expo-doctor` check the app.
- `npx expo export --platform web` exports the Expo Router client and server.

## Structure

- Use Expo SDK 59 and read its versioned API documentation before changing integrations.
- Keep route files in `src/app/` and API endpoints in `src/app/api/`. Keep reusable UI and domain logic outside `src/app/`.
- Native directories are generated. Use Expo config and config plugins.
- Use `src/theme.ts` tokens, the supplied fonts, and the Roam references in `prompt-imgs/`.

## Data and providers

- Clerk owns identity. Sanity owns published property, host, house rule and policy content. Studio is standalone.
- The npm override for Clerk's Expo peer permits SDK 59 during the beta. Remove it once the installed `@clerk/expo` release declares support for SDK 59.
- Verify the Clerk session before doing work in a protected route. Keep server secrets in API routes and seeding scripts. Keep `.env` untracked and list names in `.env.example`.
- Parse prices, guests and dates in code. Send hard constraints as parameterized GROQ filters and use Dataset Embeddings only to rank eligible stays.
- Gemini makes schema-validated decisions with low, medium, or high confidence. Code writes the queries. Low-confidence soft intent skips semantic ranking. Policy answers use high-confidence decisions and quote stored sources exactly or link to support. Invalid model output takes the provider error path.
- Keep `GOOGLE_GENERATIVE_AI_API_KEY` on the server. `ROAM_GEMINI_MODEL` defaults to `gemini-flash-latest`.
- With no Sanity Context configured, Gemini selects from published Sanity policies linked to the stay and policies marked for all stays. A configured Context endpoint uses the Dashboard Knowledge Base model and an organization token. Keep PostHog events free of guest input and personal details, and isolate analytics failures.
- The sample catalog is visibly labeled. Live requests must use configured providers and report failures.
- SerpApi Google Hotels serves vacation rental listings, photos, prices and seller links. Read `SERPAPI_API_KEY` on the server. Reuse identical searches and refresh the selected property's dated seller price before opening checkout. The seller confirms the final price and reservation.
- Link published Sanity properties by `serpApiPropertyToken` and leave legacy `bookingId` values in the schema. Keep supplier photos and prices authoritative and outside Sanity. Surface an editorial lookup failure while keeping supplier results available.
- Android voice search requires a development build with `expo-speech-recognition`. Keep typed search usable without microphone permission. Use `EXPO_PUBLIC_ROAM_API_ORIGIN` for installed builds and a reachable Expo server address for local testing.

## Workflow

- Use `Template.md` for plans. Obtain approval before writing feature code. Record the verification results and durable decisions when closing the plan.
- Keep the Git root at `D:/Roam`. Push a verified commit after each approved phase to the Roam remote on `main`.
