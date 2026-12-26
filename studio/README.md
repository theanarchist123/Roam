# Roam Studio

Set `SANITY_STUDIO_PROJECT_ID` and `SANITY_STUDIO_DATASET` in a local `.env` under `studio/`. The default `roamdemo` ID supports an unconnected build and has no catalog.

```sh
npm ci
npm run typecheck
npm run build
npm run dev
```

Connect the Sanity MCP to the intended project and deploy the schema and Studio before configuring Dataset Embeddings or the Context Knowledge Base. The project must grant the Studio origin access and the editor must have access to the dataset.

To populate a dedicated sample dataset, run `npx sanity exec scripts/seed.mjs --with-user-token` from this directory after logging in to the Sanity CLI. The script creates three fictional stays with referenced hosts, one referenced cancellation policy, and illustrative photos. It skips matching stays without changing existing documents. Use a sample dataset to keep fixtures away from live content.

Set the corresponding server-side `SANITY_PROJECT_ID`, `SANITY_DATASET`, and, for a private dataset, a read token in the root Expo environment.
