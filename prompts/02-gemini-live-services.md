# 02 · Gemini and live service verification

Status: approved

## Goal

Roam uses Gemini for rental search and policy source decisions. A configured development environment supports real sign-in, published rentals, and grounded policy answers.

## Decisions

- Use Google's Gemini API through `@ai-sdk/google` and the existing AI SDK. Keep `GOOGLE_GENERATIVE_AI_API_KEY` server-side and select a supported structured-output model.
- Keep the existing decision points and code-defined options. Validate structured results and use low, medium, and high confidence. Keep price, guest, and date parsing and GROQ query construction in code.
- Keep Sanity Context as the live Knowledge Base and return published policy text verbatim. Keep sample mode available. Provider access, role permissions, and existing dataset contents determine which live checks can run.
- Check credentials without printing them. Use provider development environments and fixture data for verification.

## Out of scope

Conversational agent tools, booking and payments, and changes to production content or billing.

## Steps

### 1. Validate local provider configuration

Inspect the saved environment and run provider probes using only the supplied credentials. Verify whether the Sanity dataset has published stays and can use Dataset Embeddings. Check access to the organization Context app and inspect existing Knowledge Bases and endpoints when authorized tools are available.

### 2. Replace Jev's decision calls

Implement server-only Gemini structured decisions for ambiguous rental types, subjective search intent, and relevance of each canonical policy candidate. Reject unknown option IDs. Preserve hard constraints. Use the current conservative fallback for invalid model responses, skip low-confidence ranking decisions, and show only high-confidence policy sources. Keep prompts and model configuration easy to edit. Update `.env.example`, remove the Jev-specific dependency, and update the setup guide.

### 3. Exercise the live flow

Verify real Clerk sign-in, load published listings, run realistic searches, and check cited policy answers as provider access permits. Compare fixtures with baseline decisions and report any differences or untested cases. Run lint, TypeScript, Expo Doctor, and the web export before pushing the verified changes.

## Verification

- Confirm anonymous catalog, search, and policy requests return HTTP 401. Confirm model secrets stay outside the client bundle.
- Test valid and invalid structured output, unknown choices, inclusive and exclusive price bounds, low-confidence decisions, and exact policy quotations.
- Exercise a signed-in user searching a published dataset and asking a policy question. Record any provider access, data, or UI blockers separately.

## AGENTS.md updates

On completion, document the Gemini model, schema validation and fallback, and the server key. Replace the prior Jev-specific instructions.

## Result

- The Gemini migration passed TypeScript, Expo lint, Expo Doctor (20 of 20), and the server web export. Chrome passed the sample search and policy regression. All three exported APIs rejected anonymous requests, and the Gemini key variable was absent from the client JavaScript bundles.
- Mocked model fixtures passed for valid and unknown choices, schema errors, low-confidence fallbacks, and high-confidence policy selection. A live Jev-to-Gemini comparison remains unverified.
- Live checks remain pending. The saved `.env` contained zero bytes at verification time. The setup guide now locates Knowledge Bases under the organization Context app and records the required organization role.
