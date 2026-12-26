# 04 · Android search and booking

Status: approved

## Goal
Sign in on Android, speak or type a request, see matching properties with their own photos and current offers, and open checkout for the selected stay and dates.

## Decisions
- Keep Expo SDK 59, Clerk sessions, Gemini server decisions and Sanity editorial content. Use a supplier API for external inventory, photos, current prices and checkout. Default to Booking.com Demand with partner credentials and supplier checkout. Confirm permitted display, caching and redirect capabilities for the account before importing records.
- Use Android speech recognition through an SDK compatible native module in a development build. Show partial transcripts, allow corrections and retain typed search when microphone access is denied. Debounce searches, cancel obsolete requests and preserve filter state.
- Use the existing Expo blur module for translucent tabs, an animated selection highlight, pressed feedback on touch and pointer hover where supported. Respect reduced motion, safe areas and system font size.

## Out of scope
This supplier checkout plan leaves payments and reservation confirmation with the supplier. A return to Roam alone never confirms a booking.

## Steps
1. Run the development build on a device or provision an emulator. Verify a Clerk test session, token persistence, authenticated API origin and sign out. Capture the reported price and font clipping, then correct shared text metrics, card and footer layout. Verify tab and card transitions on device.
2. Connect authenticated supplier discovery, offers, property specific media and attribution. Join editorial content by stable supplier ID where available. Handle missing images, expired offers and upstream errors explicitly. Test at least one real listing through search and details.
3. Connect interim and final speech transcripts and typed edits to the same search pipeline. Show loading, results, empty and retry states. Keep the latest query visible if responses arrive out of order. Exercise microphone denial, silence, correction and navigation away.
4. Make Book this stay open dates and guest selection, refresh availability and total price, and open supplier checkout for the chosen offer. Keep policy questions separately accessible. Test sold out, price change, cancellation and return.

## Verification
Run typecheck, lint, Doctor, web export and Android build. Verify live credentials separately from client behavior. Capture Android home, results, details, and booking at narrow width and enlarged text. Test a spoken search, compare results and photos to provider records, then follow a current offer to checkout on the same device. Use supplier sandbox for any final reservation test. Record actual results and push each verified phase to main.

## AGENTS.md updates
Document inventory ownership, Android API origin, speech module, checkout confirmation boundary, and device verification commands after implementation.
