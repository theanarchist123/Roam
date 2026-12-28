# 05 · SerpApi stay search

Status: in progress

## Goal

Guests can search for real vacation rentals by typing or speaking, view property photos and rates for their trip, and continue to a seller after Roam refreshes the price.

## Decisions

- Use SerpApi Google Hotels in vacation rental mode for live inventory. The server reads `SERPAPI_API_KEY`.
- Keep one supplier request per settled destination, date range, and guest count. Let SerpApi serve identical searches from its cache. Use a fresh property lookup when a guest requests an updated quote.
- Use an opaque SerpApi property token for lookup and for explicit Sanity links. Preserve existing Booking.com IDs in Sanity.
- Display known nightly and trip prices with their currency. Show a photo placeholder when the supplier provides no valid photo. Keep the sample catalog labeled.
- Keep Clerk for identity, Sanity for published editorial and policy content, and Gemini for supported ranking and policy decisions.

## Out of scope

Collecting payments, creating or confirming reservations in Roam, expanding the supported destinations, and adding automatic pagination.

## Steps

### 1. Switch live inventory to SerpApi

Update the server supplier adapter, offers route, shared offer types, Sanity schema, and editorial lookup. Send the normalized destination, dates, guest count, currency, and market to SerpApi. Map provider-supplied property tokens, photos, prices, and available attributes. Authenticate before calling the provider. Handle missing configuration, exhausted quota, upstream failures, and empty results separately. Keep credentials out of client payloads and logs. Verify and push the inventory phase.

### 2. Connect voice, listing results, and seller checkout

Update the search and listing UI to present the new offers and avoid redundant searches during text or voice edits. Keep typed search available on Android when microphone access is denied. Update the availability route and booking form to fetch fresh property details for the selected token and exact trip. Pair the displayed price with the same dated seller offer and accept only valid HTTPS seller or Google Travel checkout links returned by the provider. Show the seller and revised rate before proceeding. Show an unavailable state when no usable offer exists. Keep published policy help accessible from linked listings. Verify and push the checkout phase.

## Verification

- Run typecheck, Expo lint, Expo Doctor, and a web export.
- Verify authenticated search, deduplication, real photo mapping, absent prices and photos, quota errors, and empty results with controlled responses.
- Verify dates and guest count reach the quote lookup, changed rates are shown before continuing, and missing or invalid seller links cannot open.
- With a local SerpApi key, run a real search and quote on Android, verify typed and voice input reach the same results flow, and stop at the seller handoff. Record the exact device and cases tested.

## AGENTS.md updates

Update Data and providers to name SerpApi Google Hotels as the live inventory source and document its server credential, Sanity link field, and seller quote rules.
