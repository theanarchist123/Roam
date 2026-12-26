import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';

import { dataset, projectId } from './environment';
import { schemas } from './schema';

export default defineConfig({
  name: 'roam',
  title: 'Roam Studio',
  projectId,
  dataset,
  plugins: [structureTool()],
  schema: { types: schemas },
});
