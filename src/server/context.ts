import { ApiError } from './http';

type Tool = { name: string; inputSchema?: { properties?: Record<string, { type?: string }>; required?: string[] } };
type ToolResult = { content?: { type: string; text?: string }[]; structuredContent?: unknown; isError?: boolean };
type Endpoint = { url: string; token: string; knowledgeBase?: string };

export function hasPolicyContextConfiguration() {
  return Boolean(process.env.SANITY_CONTEXT_ORGANIZATION_ID || process.env.SANITY_CONTEXT_ENDPOINT ||
    process.env.SANITY_CONTEXT_TOKEN || process.env.SANITY_CONTEXT_KNOWLEDGE_BASE_ID);
}

function readEndpoint(): Endpoint {
  const organization = process.env.SANITY_CONTEXT_ORGANIZATION_ID;
  const endpoint = process.env.SANITY_CONTEXT_ENDPOINT;
  const token = process.env.SANITY_CONTEXT_TOKEN;
  if (!organization || !endpoint || !token || !/^[\w-]+$/.test(organization) || !/^[\w-]+$/.test(endpoint)) {
    throw new ApiError(503, 'Roam’s policy knowledge base is unavailable.');
  }
  return {
    url: 'https://api.sanity.io/v2026-12-10/context/organizations/' + organization + '/mcp/' + endpoint,
    token,
    knowledgeBase: process.env.SANITY_CONTEXT_KNOWLEDGE_BASE_ID,
  };
}

async function rpc<T>(endpoint: Endpoint, method: string, signal: AbortSignal, params?: object) {
  const id = method === 'tools/list' ? 1 : 2;
  const response = await fetch(endpoint.url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + endpoint.token, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    redirect: 'error',
  });
  if (!response.ok) throw new ApiError(502, 'Roam could not read its policy knowledge base.');
  const payload = response.headers.get('content-type')?.includes('text/event-stream')
    ? await readEvent(response, id)
    : await response.json();
  if (!payload || payload.error || payload.result === undefined) throw new ApiError(502, 'Roam received an invalid policy knowledge base response.');
  return payload.result as T;
}

async function readEvent(response: Response, id: number) {
  const reader = response.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      let boundary: RegExpExecArray | null;
      while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
        const event = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const data = event.split(/\r?\n/).filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n');
        if (!data) continue;
        try {
          const message = JSON.parse(data);
          if (message.id === id) return message;
        } catch {
          // A non-JSON notification does not contain the result.
        }
      }
      if (done || buffer.length > 1_000_000) return null;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

const pathPattern = '[a-zA-Z0-9_][a-zA-Z0-9_/-]*';
const validPath = new RegExp('^' + pathPattern + '$');
const validCitation = new RegExp('^' + pathPattern + '#[1-9][0-9]*$');

export function citationIds(value: unknown, inheritedPath = ''): string[] {
  if (typeof value === 'string') {
    const ids = Array.from(value.matchAll(new RegExp('\\b(' + pathPattern + '#[1-9][0-9]*)\\b', 'g')), (item) => item[1]);
    let path = inheritedPath;
    for (const line of value.split(/\r?\n/)) {
      const heading = new RegExp('^\\s*(?:#{1,6}\\s+|(?:entry )?path:\\s*)`?(' + pathPattern + ')`?(?:\\s*\\[.*\\])?\\s*$', 'i').exec(line);
      if (heading) path = heading[1];
      if (path) for (const marker of line.matchAll(/\[([1-9]\d*)\]/g)) ids.push(path + '#' + marker[1]);
    }
    return ids;
  }
  if (Array.isArray(value)) return value.flatMap((item) => citationIds(item, inheritedPath));
  if (!value || typeof value !== 'object') return [];
  const entry = value as Record<string, unknown>;
  const path = [entry.entryPath, entry.entry_path, entry.path, inheritedPath].find((item): item is string => typeof item === 'string' && validPath.test(item)) ?? '';
  const marker = [entry.marker, entry.citationNumber, entry.citation_number].find((item): item is number => typeof item === 'number' && Number.isInteger(item) && item > 0);
  return [...(path && marker ? [path + '#' + marker] : []), ...Object.values(entry).flatMap((item) => citationIds(item, path))];
}

export function citedPassages(value: unknown): string[] {
  if (typeof value === 'string') return value.includes('«') && value.includes('»') ? [value.replace(/[«»]/g, '')] : [];
  if (Array.isArray(value)) return value.flatMap(citedPassages);
  if (value && typeof value === 'object') return Object.values(value).flatMap(citedPassages);
  return [];
}

function toolArguments(tool: Tool, names: string[], value: string | string[], endpoint: Endpoint) {
  const schema = tool.inputSchema?.properties;
  const key = names.find((name) => schema?.[name]);
  if (!key) throw new ApiError(502, 'Roam’s policy knowledge base has an incompatible tool configuration.');
  const type = schema?.[key]?.type;
  const input = type === 'array' && typeof value === 'string' ? [value] : value;
  if (type === 'string' && Array.isArray(input)) throw new ApiError(502, 'Roam’s policy source tool has an incompatible argument.');
  const props = { [key]: input };
  if (!schema?.knowledgeBase) return props;
  if (tool.inputSchema?.required?.includes('knowledgeBase') && !endpoint.knowledgeBase) {
    throw new ApiError(503, 'Select the Roam policy knowledge base on the server.');
  }
  return endpoint.knowledgeBase ? { ...props, knowledgeBase: endpoint.knowledgeBase } : props;
}

async function call(tool: Tool, endpoint: Endpoint, signal: AbortSignal, args: object) {
  const result = await rpc<ToolResult>(endpoint, 'tools/call', signal, { name: tool.name, arguments: args });
  if (result.isError) throw new ApiError(502, 'The Roam policy knowledge base could not complete the lookup.');
  return [result.structuredContent, ...(result.content ?? []).filter(({ type }) => type === 'text').map(({ text }) => {
    try { return JSON.parse(text ?? ''); } catch { return text; }
  })];
}

export async function retrievedPolicyPassages(query: string, signal: AbortSignal) {
  const endpoint = readEndpoint();
  try {
    const { tools } = await rpc<{ tools: Tool[] }>(endpoint, 'tools/list', signal);
    const search = tools.find((tool) => tool.name === 'kb_search');
    const read = tools.find((tool) => tool.name === 'kb_read_source');
    if (!search || !read) throw new ApiError(503, 'The Context endpoint must include a Roam Knowledge Base source.');

    const sections = await call(search, endpoint, signal, toolArguments(search, ['query', 'queries', 'keywords', 'search'], query, endpoint));
    const ids = [...new Set(citationIds(sections))].filter((id) => validCitation.test(id)).slice(0, 6);
    if (!ids.length) return [];
    return citedPassages(await call(read, endpoint, signal, toolArguments(read, ['citations', 'citationIds', 'citation_ids'], ids, endpoint)));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(502, 'Roam did not receive a policy source. Try again.');
  }
}
