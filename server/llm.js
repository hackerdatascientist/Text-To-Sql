import { config } from './config.js';

/** Minimal OpenAI-compatible JSON chat call. Never logs the key. */
export function llmAvailable() {
  return config.apiKey.length > 0;
}

export async function chatJSON({ system, user, timeoutMs = 12000 }) {
  if (!llmAvailable()) throw new Error('model_not_configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`model_http_${response.status}${detail ? `: ${detail.slice(0, 120)}` : ''}`);
    }
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) throw new Error('model_empty_response');
    return parseJsonLoose(content);
  } finally {
    clearTimeout(timer);
  }
}

function parseJsonLoose(text) {
  const cleaned = text.replace(/```json/gi, '```').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('model_invalid_json');
  return JSON.parse(cleaned.slice(start, end + 1));
}
