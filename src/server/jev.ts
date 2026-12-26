import { typeSafeAi } from '@ai-sdk/typesafe-ai';
import { ApiError } from './http';

export function jevModel() {
  if (!process.env.TYPESAFE_AI_API_KEY) throw new ApiError(503, 'Roam’s decision service is unavailable.');
  return typeSafeAi.decisionModel('jev-latest');
}
