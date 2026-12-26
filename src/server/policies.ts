import type { QuotedPolicy } from '@/domain/policy';
import type { Policy } from '@/domain/stays';
import { retrievedPolicyPassages } from './context';
import { selectPolicySources } from './gemini';
import { ApiError } from './http';
import { contentClient } from './sanity';

type StayPolicyScope = { title: string; policies: Policy[] };
type PolicyScope = { stay: StayPolicyScope; global: Policy[] };
const scopeQuery = `{
  "stay": *[_type == "property" && _id == $id][0]{
    title,
    "policies": array::compact(coalesce(policies[]->{"id": _id, topic, title, text}, []) + coalesce(houseRules[]->{"id": _id, "topic": "house-rules", title, text}, []))
  },
  "global": *[_type == "policy" && appliesToAllStays == true]{"id": _id, topic, title, text}
}`;

export function groundedPolicies({ stay, global }: PolicyScope, passages: string[]): QuotedPolicy[] {
  const scoped = [
    ...stay.policies.map((policy) => ({ ...policy, source: stay.title })),
    ...global.map((policy) => ({ ...policy, source: 'Roam policy' })),
  ];
  const unique = new Map<string, QuotedPolicy>();
  for (const { id, title, text, source } of scoped) {
    const canonical = text?.trim();
    if (!canonical || unique.has(id) || !passages.some((passage) => passage.includes(canonical))) continue;
    unique.set(id, { id, title, text, source });
  }
  return [...unique.values()];
}

export async function propertyPolicyAnswer(id: string, question: string, signal: AbortSignal) {
  const client = contentClient();
  const result = await client.fetch<{ stay: StayPolicyScope | null; global: Policy[] }>(scopeQuery, { id }, { signal });
  if (!result.stay) throw new ApiError(404, 'This stay is unavailable.');

  const passages = await retrievedPolicyPassages(result.stay.title + ' ' + question, signal);
  const candidates = groundedPolicies({ stay: result.stay, global: result.global }, passages).slice(0, 8);
  if (!candidates.length) return [];

  try {
    const sources = candidates.map(({ title, text, source }) => ({ title, text, source }));
    const selected = await selectPolicySources(question, result.stay.title, sources, signal);
    return selected.slice(0, 3).map((index) => candidates[index]);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, 'Roam could not select a policy source. Try again or open Help & support.');
  }
}
