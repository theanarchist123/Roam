declare const process: {
  env: { SANITY_STUDIO_PROJECT_ID?: string; SANITY_STUDIO_DATASET?: string };
};

export const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'roamdemo';
export const dataset = process.env.SANITY_STUDIO_DATASET || 'production';
