import type { Policy, PolicyTopic, Stay } from './stays';

const topicPatterns: Record<PolicyTopic, RegExp> = {
  cancellation: /cancel|refund/i,
  pets: /\bpets?\b|\bdogs?\b|\bcats?\b|animals?/i,
  'check-in': /check[ -]?in|arrival|arrive/i,
  'check-out': /check[ -]?out|departure|leave by/i,
  'house-rules': /rules|quiet hours|noise|smok|part(y|ies)/i,
  booking: /reserv|book/i,
};

export function policyCandidates(question: string, policies: Policy[]) {
  return policies.filter((policy) => topicPatterns[policy.topic].test(question));
}

export type QuotedPolicy = { id: string; title: string; text: string; source: string; url?: string };

export function matchingPolicyQuotes(stay: Pick<Stay, 'policies' | 'title'>, question: string): QuotedPolicy[] {
  return policyCandidates(question, stay.policies).map(({ id, title, text }) => ({ id, title, text, source: stay.title }));
}
