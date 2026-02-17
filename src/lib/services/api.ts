import type { Message, MessageParam } from '$lib/types';
import { browser } from '$app/environment';

const API_URL = browser ? (import.meta.env.VITE_API_URL || 'http://localhost:3000') : '';

/**
 * Convert Message[] to backend MessageParam[] format
 */
function messagesToParams(messages: Message[]): MessageParam[] {
	return messages.map((msg) => ({
		role: msg.role,
		content: msg.content
	}));
}

/**
 * Send a message and return an EventSource for SSE streaming
 */
export function sendMessage(message: string, history: Message[]): EventSource {
	const params = messagesToParams(history);
	params.push({ role: 'user', content: message });

	// Create EventSource with POST data via URL params
	const url = new URL(`${API_URL}/chat`);
	const eventSource = new EventSource(url.toString(), {
		withCredentials: false
	});

	// We need to send the POST request separately since EventSource only supports GET
	// Instead, we'll use fetch to POST and then listen to SSE
	fetch(`${API_URL}/chat`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({ messages: params })
	}).catch(() => {
		// Silently handle error
	});

	return eventSource;
}

/**
 * Alternative implementation using fetch with streaming
 */
export async function* streamMessage(
	message: string,
	history: Message[]
): AsyncGenerator<{ type: string; data: any }> {
	const historyParams = messagesToParams(history);

	try {
		const response = await fetch(`${API_URL}/chat`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Accept: 'text/event-stream'
			},
			body: JSON.stringify({
				message,
				history: historyParams
			})
		});

		// Check if response is JSON (off-topic response) vs SSE stream
		const contentType = response.headers.get('content-type');

		if (contentType?.includes('application/json')) {
			// Off-topic response from guardrails
			const data = await response.json();
			yield { type: 'off_topic', data };
			return;
		}

		if (!response.ok) {
			throw new Error(`HTTP error! status: ${response.status}`);
		}

		if (!response.body) {
			throw new Error('No response body');
		}

		const reader = response.body.getReader();
		const decoder = new TextDecoder();
		let buffer = '';
		let currentEventType = '';

		while (true) {
			const { done, value } = await reader.read();
			if (done) {
				break;
			}

			const chunk = decoder.decode(value, { stream: true });
			buffer += chunk;
			const lines = buffer.split('\n');
			buffer = lines.pop() || '';

			for (const line of lines) {
				// Parse "event: type" line
				if (line.startsWith('event: ')) {
					currentEventType = line.slice(7).trim();
				}
				// Parse "data: {...}" line
				else if (line.startsWith('data: ')) {
					const data = line.slice(6).trim();
					if (data === '[DONE]') {
						yield { type: 'done', data: null };
						return;
					}
					try {
						const parsed = JSON.parse(data);
						// Yield event with type from "event:" line and data from "data:" line
						yield { type: currentEventType, data: parsed };
						currentEventType = ''; // Reset for next event
					} catch (e) {
						// Silently ignore parse errors
					}
				}
				// Empty line signals end of event
				else if (line === '') {
					// Event boundary - reset type if not already consumed
					currentEventType = '';
				}
			}
		}
	} catch (error) {
		yield { type: 'error', data: { message: 'Connection error' } };
	}
}

/**
 * Check if backend is available
 */
export async function checkHealth(): Promise<boolean> {
	try {
		const response = await fetch(`${API_URL}/health`);
		return response.ok;
	} catch {
		return false;
	}
}
