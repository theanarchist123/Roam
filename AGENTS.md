# Roam

Roam is an Expo vacation rental app. See [Starter-prompt.md](Starter-prompt.md) for product rules and [the approved build plan](prompts/01-build-roam.md) for phase verification.

## Commands

- `npx expo start` starts the app. `npx expo install` installs SDK compatible app dependencies.
- `npm run typecheck`, `npx expo lint`, and `npx expo-doctor` check the app.
- `npx expo export --platform web` exports the Expo Router client and server.

## Structure

- Use Expo SDK 58 and read its versioned API documentation before changing integrations.
- Keep route files in `src/app/` and API endpoints in `src/app/api/`. Keep reusable UI and domain logic outside `src/app/`.
- Native directories are generated. Use Expo config and config plugins.
- Use `src/theme.ts` tokens, the supplied fonts, and the Roam references in `prompt-imgs/`.

## Data and providers

- Clerk owns identity. Sanity owns published property, host, house rule and policy content. Studio is standalone.
- Verify the Clerk session before doing work in a protected route. Keep server secrets in API routes and seeding scripts. Keep `.env` untracked and list names in `.env.example`.
- Parse prices, guests and dates in code. Send hard constraints as parameterized GROQ filters and use Dataset Embeddings only to rank eligible stays.
- Jev makes typed decisions. Code writes the queries. Policy answers quote stored sources exactly or link to support.
- Keep `ai` and `@ai-sdk/typesafe-ai` pinned together. The server relies on their experimental decision API.
- Sanity Context uses the current Dashboard Knowledge Base model and an organization token. Keep PostHog events free of guest input and personal details, and isolate analytics failures.
- The sample catalog is visibly labeled. Live requests must use configured providers and report failures.

## Workflow

- Use `Template.md` for plans. Obtain approval before writing feature code. Record the verification results and durable decisions when closing the plan.
- Keep the Git root at `D:/Roam`. Push a verified commit after each approved phase to the Roam remote on `main`.
