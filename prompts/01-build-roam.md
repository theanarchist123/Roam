# 01 · Build Roam

Status: done

## Goal

Guests can browse rentals, describe a stay in one sentence and get ranked results, and ask a listing question to see the exact relevant Roam policy or stay text with its source.

## Decisions

- Use Expo SDK 58, React Native, TypeScript, and Expo Router. Keep screens in `src/app/`, shared code outside it, API routes in `src/app/api/`, and native projects generated. Use `npx expo install` for app dependencies.
- Write the implementation from scratch. Use the supplied Roam mockups as the design source and the reference repository only to check assets or integration details.
- Use the supplied Plus Jakarta Sans fonts. Use `prompt-imgs/design.png` for the token palette: yellow `#FFC629`, lavender `#C9B4FF`, ink `#0B0B1A`, muted ink `#6B7280`, white `#FFFFFF`, surface gray `#F4F5F7`, border gray `#E5E7EB`, and translucent white navigation. Estimate mobile spacing at 16–20 pt gutters, 16–24 pt card radii, and at least 44 pt touch targets. Use the reference screen proportions and validate the estimates on-device.
- Use supplied usable brand assets, Expo-compatible icons, and clearly marked substitute property photos when a matching standalone image is unavailable. Keep reference screenshots separate from runtime assets.
- Keep auth in Clerk, property content in Sanity, relevance ranking in Sanity Dataset Embeddings, typed classification in Jev, policy retrieval in Sanity Context, and analytics in PostHog. The Expo API owns orchestration and verifies Clerk sessions before doing work.
- Include a clearly labeled local sample catalog so the visual flows can be tested without service keys. Search and policy answers against live content require an authenticated Clerk session and configured services.
- Initialize a Git repository inside `D:\Roam` because the drive root has its own repository. Use branch `main` and the supplied Roam remote. Verify and push each phase as a separate commit. Keep secrets, generated files, and installed local skills out of the commits.

## Out of scope

Payment processing, live reservations, host operations, cross-device saved stays, production publishing, and unrelated follow-up prompts. Show available navigation and accurately label any parts that require those later features. Provider credentials and dashboard entitlements are prerequisites for live service checks.

## Steps

### 1. Expo foundation, design system, and working sample screens

Bootstrap Expo at the workspace root and configure the Roam name, scheme, fonts, icons, type checks, lint, web preview, and environment example. Add reusable type, surface, button, input, filter, listing, policy, and navigation components.

Implement onboarding with a scenic backdrop, Skip, a lower white sheet, three steps, and the highlighted primary action. Implement custom sign-in, sign-up, and verification layouts with leading icons, password visibility, and provider actions ready for Clerk. Implement Home with the Roam wordmark, avatar, oversized headline, lavender prompt action, category chips, photo cards, and floating Home/Search/Trips/Profile tabs. Implement Search with a free-text field, filters, sort, real result count, and stable result rows. Implement Details with a gallery, ratings, amenities, policy cards, host row, share/save actions, and a bottom price bar. Implement Profile with identity, trip and saved counts, account rows and support, plus a Trips empty state. Use consistent scroll, keyboard, safe-area, spacing and accessible control behavior.

Supply typed sample stays and sample policies. Support category filters, navigation, saved state, listing actions, and a clearly labeled sample search without pretending to log in or book. Run lint, type check, and an Expo web preview/export, document visual differences, then commit and push Phase 1.

### 2. Clerk and Sanity content

Use the Clerk CLI for project setup and current Clerk Expo documentation for the custom UI. Wire email/password registration, email verification, sign-in, sign-out, Google sign-on and eligible Apple sign-on with redirect handling. Store the Clerk client token through its supported Expo token cache. Render real profile details when signed in. Use a server-side Clerk verifier on protected API routes. Handle unavailable providers, verification retries, and unsupported client surfaces.

Create the standalone `studio/` app. Add host, property, policy and house rule schemas with references and Sanity-generated IDs. Put descriptive ranking text, exact filterable fields, and any blocked date ranges on the property itself. Seed representative original sample content without overwriting existing content. Use the Sanity MCP for supported content operations and deployment where available. Wire app catalog and detail reads to published data, with loading, empty, and retry states. Document CLI/dashboard setup and list deployment prerequisites. Validate Studio build, the Expo app and auth paths, then commit and push Phase 2.

### 3. Ranked natural-language search

Add `src/app/api/search+api.ts` and a pure constraint parser. Parse prices, guest counts and dates in code. Preserve exclusive versus inclusive price caps, explicit date validation and blocked-range overlap. Use Jev typed decisions for ambiguous choices and extract soft descriptors separately. Never use model output to write GROQ or invent numeric values.

Build queries from typed, allowlisted fields and pass all user values as GROQ parameters. Apply price, place, property type, guests, amenities, pet suitability and applicable date constraints hard, then use `text::semanticSimilarity()` inside `score()` for soft intent. Keep sorting deterministic and make constraint chips editable. Pin the compatible `ai` and `@ai-sdk/typesafe-ai` versions after checking that they export `experimental_evaluate` and the Jev provider. Surface an honest unavailable state for missing service configuration. Verify sample and live cases as credentials permit, then commit and push Phase 3.

### 4. Verbatim policy answers and analytics

Add `src/app/api/policy+api.ts` and the policy sheet reachable from listing details. Scope retrieval to the requested stay and relevant published Roam policies. Use a dedicated Sanity Context Knowledge Base endpoint and organization-level Context Viewer token. Follow the current Context Dashboard migration guide. Use Jev only to select supported topics and source candidates. Render stored text verbatim with its source instead of using a model to compose an answer. Offer a support path when no source answers the question.

Add PostHog manual funnel events, identify the signed-in user with the opaque Clerk ID, and reset at sign-out. Keep typed text, personal data and tokens out of tracking. Failure to capture analytics must never prevent a guest action. Run the complete build and regression checks, document remaining credential-dependent checks, then commit and push Phase 4.

## Verification

- Run `npx expo lint`, `npx tsc --noEmit`, `npx expo-doctor`, and a server-mode web export. Run the Studio build once it exists. Check the local commit against the remote ref after each push.
- Exercise onboarding, custom auth and verification, Home categories, search, filters, sorting, property navigation, policy sheet, profile, saved state, Trips, and back navigation. Cover loading, errors, empty results, disabled service states, and narrow viewports. Compare screenshots with the supplied references in iOS Simulator when macOS is available. Record Windows web or Android observations as such.
- Check unauthenticated requests, validation errors, credential handling, strict price and guest filters, date overlap, pet/amenity combinations, and ranking without displacing hard constraints. Try “quiet pet friendly cabin with a hot tub under $300 a night.”
- Ask a supported cancellation or pet question and compare displayed text byte-for-byte with the stored source. Try an unsupported question and confirm the support path. Check authenticated identification and failure-isolated, content-free analytics.
- End-to-end with configured services: sign in, submit a realistic stay description, open a returned stay, ask a question, and confirm the quoted policy belongs to that stay or a relevant Roam policy. Report whichever live checks are blocked by missing access.

## AGENTS.md updates

During Phase 1, establish the project instructions from the starter prompt. Preserve responsibility boundaries, the secret-handling rules, and the plan/approval workflow. Add the confirmed SDK and repository conventions. Keep longer phase history in this plan.

## Result

- Phase 1: Expo lint, TypeScript, Expo Doctor (20 of 20), and server mode web export passed. Chrome at 390 px exercised onboarding, account screens, category and search filters, listing gallery, saved stays after reload, sourced sample policy answers, and Trips.
- Visual comparison used Chrome on Windows. Photo substitutes, icon shapes, top safe areas, and mobile spacing differ from the rendered references. iOS Simulator is unavailable on Windows.
- Phase 2: Expo type check, lint, and server mode export passed for the initial Clerk and Sanity integration. The exported catalog route returned HTTP 401 without a token and HTTP 503 when Clerk keys were absent. The seed script passed Node syntax checking. Studio TypeScript and its production build passed in Ubuntu after the Phase 2 push. Clerk login, live catalog reads, seed mutations, and schema deployment require provider access.
- Phase 3: The shared parser and the actual parameterized GROQ filter passed fixture checks for price boundaries, guest limits, location wording, included and excluded amenities, pets, blocked dates, invalid dates, and removing a constraint. The exact Jev package pair is recorded in the lockfile. Live Jev and Dataset Embeddings validation requires configured credentials and a published dataset.
- Phase 4: App TypeScript, Expo lint, Expo Doctor (20 of 20), server web export, and the Android JavaScript bundle passed in Ubuntu. Chrome at 390 px passed the full sample flow from onboarding through search and sourced policy answers, including price boundaries and saved stays after reload. All three exported API routes returned HTTP 401 to anonymous requests. Context and PostHog fixture checks covered verbatim source text, stay scope, allowlisted event properties, identity reset, and failure isolation. Live Context retrieval and PostHog delivery require provider access.
