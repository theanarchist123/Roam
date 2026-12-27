import { policyCandidates, type QuotedPolicy } from '@/domain/policy';
import type { Policy } from '@/domain/stays';
import { hasPolicyContextConfiguration, retrievedPolicyPassages } from './context';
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

function scopedPolicies({ stay, global }: PolicyScope) {
  const scoped = [
    ...stay.policies.map((policy) => ({ ...policy, source: stay.title })),
    ...global.map((policy) => ({ ...policy, source: 'Roam policy' })),
  ];
  const unique = new Map<string, Policy & { source: string }>();
  for (const policy of scoped) {
    if (policy.text?.trim() && !unique.has(policy.id)) unique.set(policy.id, policy);
  }
  return [...unique.values()];
}

export function groundedPolicies(scope: PolicyScope, passages: string[]): QuotedPolicy[] {
  return scopedPolicies(scope)
    .filter(({ text }) => passages.some(passage => passage.includes(text.trim())))
    .map(({ id, title, text, source }) => ({ id, title, text, source }));
}

export async function propertyPolicyAnswer(id: string, question: string, signal: AbortSignal) {
  const client = contentClient();
  const result = await client.fetch<{ stay: StayPolicyScope | null; global: Policy[] }>(scopeQuery, { id }, { signal });
  if (!result.stay) throw new ApiError(404, 'This stay is unavailable.');

  const scope = { stay: result.stay, global: result.global };
  const scoped = scopedPolicies(scope);
  if (!scoped.length) return [];
  const topicMatches = new Set(policyCandidates(question, scoped).map(({ id }) => id));
  const candidates = (hasPolicyContextConfiguration()
    ? groundedPolicies(scope, await retrievedPolicyPassages(result.stay.title + ' ' + question, signal))
    : [...scoped.filter(({ id }) => topicMatches.has(id)), ...scoped.filter(({ id }) => !topicMatches.has(id))]
  ).slice(0, 8);
  if (!candidates.length) return [];

  try {
    const sources = candidates.map(({ title, text, source }) => ({ title, text, source }));
    const selected = await selectPolicySources(question, result.stay.title, sources, signal);
    return selected.slice(0, 3).map((index) => {
      const { id, title, text, source } = candidates[index];
      return { id, title, text, source };
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, 'Roam could not select a policy source. Try again or open Help & support.');
  }
}
