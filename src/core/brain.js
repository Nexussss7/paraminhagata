// Thin wrapper over local LLM servers. Two backends:
//   - ollama: POST {baseUrl}/api/chat
//   - openai-compatible: POST {baseUrl}/chat/completions
// Both consume an OpenAI-style messages array.

export async function pingBrain(brain) {
  const url = brain.provider === 'ollama'
    ? new URL('/api/tags', brain.baseUrl).toString()
    : new URL('/models', brain.baseUrl).toString();
  const res = await fetch(url, { headers: authHeaders(brain) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return true;
}

export async function chat(brain, messages, { signal } = {}) {
  if (brain.provider === 'ollama') return ollamaChat(brain, messages, signal);
  return openaiChat(brain, messages, signal);
}

async function ollamaChat(brain, messages, signal) {
  const url = new URL('/api/chat', brain.baseUrl).toString();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: brain.model, messages, stream: false }),
    signal,
  });
  if (!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data?.message?.content?.trim() || '';
}

async function openaiChat(brain, messages, signal) {
  const url = new URL('/chat/completions', brain.baseUrl).toString();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...authHeaders(brain) },
    body: JSON.stringify({ model: brain.model, messages, stream: false }),
    signal,
  });
  if (!res.ok) throw new Error(`LLM ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content?.trim() || '';
}

function authHeaders(brain) {
  return brain.apiKey ? { authorization: `Bearer ${brain.apiKey}` } : {};
}
