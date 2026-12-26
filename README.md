# Roam

Expo rental discovery for guests who know how they want their stay to feel.

## Run locally

Requires Node 24 and npm.

```sh
npm ci
npx expo start --web
```

Select **Skip** to browse the sample catalog without provider credentials. Search for a cabin, save a stay, and open **Ask about policies** to view sample source text. Accounts require Clerk configuration, and saved stays live on this device.

```sh
npm run typecheck
npx expo lint
npx expo-doctor
npx expo export --platform web
```

The screen references are in `prompt-imgs/`. The app uses the supplied Plus Jakarta Sans fonts and illustrative Unsplash photos. The mockup photos are available only inside the reference images.

[Approved implementation plan](prompts/01-build-roam.md) · [Sample photography](assets/stays/SOURCES.md)
