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

## Result
- The native API uses a configured server origin or the development host. The tab bar targets native blur on supported Android versions, adds pointer and touch feedback, and scales with text. Layout and navigation changes are in `394993a`.
- Typed edits and partial transcripts use the same debounced search. A final transcript runs immediately. The Android speech dependency is installed and the SDK config plugin requests microphone access.
- Booking.com Demand v3.3 supplies the first page of offers across eight configured destinations. Roam fetches supplier photos with the corresponding accommodation IDs. Guests review an availability quote, then Roam rechecks the total before opening the Booking.com URL.
- TypeScript, lint, web and Android bundle exports and supplier fixtures passed. Expo Doctor passed all 20 checks. The development server rejected unauthenticated requests to both supplier endpoints.
- Chrome completed real Clerk test email verification, opened the signed in home screen and read the protected catalog. The sign up form mounts Clerk's CAPTCHA control on web for interactive challenges. Live supplier verification requires partner credentials. A full native sign in and a spoken search still need verification.
- A 360 px Chrome test exercised typed search and simulated partial and final speech events. Booking fixtures exercised the date form, initial quote, price change and supplier handoff. The filter and microphone controls retain space when the search input is long. Destination chips can override the destination inferred from the query.
- A native x86_64 debug APK built with Windows SDK CMake 3.31.6 using `gradlew.bat assembleDebug -Pandroid.cmakeVersion=3.31.6 -PreactNativeArchitectures=x86_64` from the generated Android directory. It ran on the Android 35 emulator using localhost Metro over ADB. The Clerk sign in screen and microphone control rendered, and a search screen capture at 320 dp with 130 percent text exposed a clipped sort control. The results header now wraps at narrow widths.
- PostHog uses the US ingestion URL in the local environment. The SDK endpoint returned 200 and Android reached Metro through the forwarded port. Only the Clerk development key warning appeared in the filtered application log.
- A second native capture at 320 dp and 130 percent text showed the complete sort control and nightly rate. Separate price and unit labels fix the Android text clipping in the stay footer.
- A native password sign in reached Clerk email verification and exposed a crash on the signed in home screen. The supplier form no longer uses `Intl.Locale`, which this Android runtime lacks. Clerk requests and policy lookups time out with a visible message.
- After the fix, an Android emulator development account signed in, passed Clerk email verification and reached the signed in home screen with a response from the authenticated API. Chrome verification, typecheck and lint also passed.
- Policy lookup uses published stay and global policies when Context credentials are absent. Live Gemini Flash-Lite returned the exact check in policy from a test record, declined an unrelated question and returned no quote for a stay without a policy. The connected Sanity dataset returned zero published stays and policies.
- Supplier search joins published Sanity notes, amenities and policy links by Booking.com accommodation ID. The browser fixture opened the linked policies, returned to details and completed the quote and checkout flow. The join fixture verified that supplier prices and photos are preserved and results remain available if Sanity fails.
- The selected tab highlight fades on selection and respects reduced motion. Live inventory and checkout verification still require both Booking.com partner values.
- The Android emulator switched between Search and Trips and showed the selected highlight. Denying microphone permission showed the recovery message, and typed search remained usable. A spoken utterance through the Android microphone still needs verification.
- A prerecorded English phrase reached the native Android recognizer, which returned no transcript. The recognizer logged an English language pack error during the test. The temporary audio input was removed after testing. Live speech and Booking.com checkout verification remain open.
