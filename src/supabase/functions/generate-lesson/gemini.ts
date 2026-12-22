// LEX-28: the only file that knows about Gemini. To try another provider, write a function
// with the same signature (CallModel) and pass it to generateNotes instead.

import { REQUEST_TIMEOUT_MS } from './config.ts';
import { RESPONSE_SCHEMA } from './prompt.ts';
import type { CallModel } from './pipeline.ts';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export class ModelError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export function createGeminiCaller(apiKey: string, model: string): CallModel {
  return async (systemInstruction, userMessage) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${API_BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
          },
        }),
      });

      if (!response.ok) {
        // 429 = quota reached, 5xx = Google problem. The body is not logged: it may echo the request.
        throw new ModelError(`Gemini returned HTTP ${response.status}`, response.status);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('');
      if (!text) throw new ModelError('Gemini returned an empty answer');
      return text;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ModelError(`Gemini did not answer in ${REQUEST_TIMEOUT_MS / 1000} s`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  };
}
