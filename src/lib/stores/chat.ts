import { writable } from 'svelte/store';
import type { Message, ToolCall } from '$lib/types';

interface ChatState {
	messages: Message[];
	isStreaming: boolean;
	currentToolCalls: ToolCall[];
}

function createChatStore() {
	const { subscribe, set, update } = writable<ChatState>({
		messages: [],
		isStreaming: false,
		currentToolCalls: []
	});

	let currentAssistantMessageId: string | null = null;

	return {
		subscribe,
		addUserMessage: (content: string) => {
			update((state) => ({
				...state,
				messages: [
					...state.messages,
					{
						id: crypto.randomUUID(),
						role: 'user',
						content,
						timestamp: new Date()
					}
				]
			}));
		},
		startAssistantMessage: () => {
			currentAssistantMessageId = crypto.randomUUID();
			update((state) => ({
				...state,
				isStreaming: true,
				currentToolCalls: [],
				messages: [
					...state.messages,
					{
						id: currentAssistantMessageId!,
						role: 'assistant',
						content: '',
						timestamp: new Date(),
						toolCalls: []
					}
				]
			}));
		},
		appendText: (delta: string) => {
			update((state) => {
				const messages = [...state.messages];
				const lastMessage = messages[messages.length - 1];
				if (lastMessage && lastMessage.role === 'assistant') {
					// Fix spacing issues between tokens
					const currentContent = lastMessage.content;
					const lastChar = currentContent.slice(-1);
					const firstChar = delta.charAt(0);

					// Add space if:
					// - Current content ends with punctuation or closing bracket
					// - Next delta starts with letter, number, or opening bracket
					const needsSpace =
						currentContent.length > 0 &&
						/[.!?:)\]}'"]$/.test(lastChar) &&
						/^[A-Za-z0-9([]/.test(firstChar);

					lastMessage.content += (needsSpace ? ' ' : '') + delta;
				}
				return { ...state, messages };
			});
		},
		addToolCall: (name: string, input: any) => {
			const toolCall: ToolCall = {
				name,
				input,
				status: 'pending'
			};
			update((state) => {
				const messages = [...state.messages];
				const lastMessage = messages[messages.length - 1];
				if (lastMessage && lastMessage.role === 'assistant') {
					lastMessage.toolCalls = [...(lastMessage.toolCalls || []), toolCall];
				}
				return {
					...state,
					messages,
					currentToolCalls: [...state.currentToolCalls, toolCall]
				};
			});
		},
		markToolComplete: (name: string, status: 'complete' | 'error' = 'complete') => {
			update((state) => {
				const messages = [...state.messages];
				const lastMessage = messages[messages.length - 1];
				if (lastMessage && lastMessage.role === 'assistant' && lastMessage.toolCalls) {
					const toolCall = lastMessage.toolCalls.find((t) => t.name === name && t.status === 'pending');
					if (toolCall) {
						toolCall.status = status;
					}
				}
				const currentToolCalls = state.currentToolCalls.map((t) =>
					t.name === name && t.status === 'pending' ? { ...t, status } : t
				);
				return { ...state, messages, currentToolCalls };
			});
		},
		stopStreaming: () => {
			update((state) => ({
				...state,
				isStreaming: false,
				currentToolCalls: []
			}));
			currentAssistantMessageId = null;
		},
		setError: (errorMessage: string) => {
			update((state) => {
				const messages = [...state.messages];
				const lastMessage = messages[messages.length - 1];
				if (lastMessage && lastMessage.role === 'assistant' && !lastMessage.content) {
					lastMessage.content = `Error: ${errorMessage}`;
				} else {
					messages.push({
						id: crypto.randomUUID(),
						role: 'assistant',
						content: `Error: ${errorMessage}`,
						timestamp: new Date()
					});
				}
				return { ...state, messages, isStreaming: false, currentToolCalls: [] };
			});
			currentAssistantMessageId = null;
		},
		reset: () => {
			set({
				messages: [],
				isStreaming: false,
				currentToolCalls: []
			});
			currentAssistantMessageId = null;
		}
	};
}

export const chatStore = createChatStore();
