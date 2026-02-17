<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { chatStore } from '$lib/stores/chat';
	import { streamMessage, checkHealth } from '$lib/services/api';
	import ChatMessage from '$lib/components/ChatMessage.svelte';

	let input = $state('');
	let messagesContainer: HTMLDivElement;
	let statusMessage = $state('');

	async function scrollToBottom() {
		await tick();
		if (messagesContainer) {
			messagesContainer.scrollTop = messagesContainer.scrollHeight;
		}
	}

	onMount(async () => {
		await checkHealth();
	});

	async function sendMessage() {
		if (!input.trim() || $chatStore.isStreaming) return;

		const userMessage = input.trim();
		input = '';
		statusMessage = '';

		chatStore.addUserMessage(userMessage);
		chatStore.startAssistantMessage();
		await scrollToBottom();

		try {
			// Only send last 4 messages as history (last 2 exchanges: user + assistant pairs)
			// Excludes current assistant message being created
			const history = $chatStore.messages.slice(0, -1).slice(-4);
			for await (const event of streamMessage(userMessage, history)) {
				switch (event.type) {
					case 'text':
						chatStore.appendText(event.data.delta);
						await scrollToBottom();
						break;

					case 'tool_call':
						chatStore.addToolCall(event.data.name, event.data.input);
						break;

					case 'tool_result':
						chatStore.markToolComplete(event.data.name);
						break;

					case 'done':
						chatStore.stopStreaming();
						statusMessage = '';
						break;

					case 'off_topic':
						chatStore.stopStreaming();
						chatStore.appendText(event.data.message || 'This query is outside my scope.');
						statusMessage = '';
						break;

					case 'error':
						chatStore.setError(event.data.message || 'An error occurred');
						statusMessage = 'Error: ' + (event.data.message || 'An error occurred');
						break;
				}
			}
		} catch (error) {
			chatStore.setError('Connection error. Please try again.');
			statusMessage = 'Connection error';
		}
	}

	function handleKeypress(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			sendMessage();
		}
	}

	function setSuggestion(text: string) {
		input = text;
	}
</script>

<svelte:head>
	<title>DOL Open Data Portal Assistant</title>
</svelte:head>

<div class="chat-container">
	<div class="messages" bind:this={messagesContainer}>
		{#if $chatStore.messages.length === 0}
			<div class="welcome">
				<div class="welcome-content">
					<h1>How can I help you today?</h1>
					<p>Ask questions about Department of Labor datasets</p>
				</div>
				<div class="suggestions">
					<button class="suggestion" onclick={() => setSuggestion('Show me OSHA datasets')}>
						<span class="suggestion-text">Show me OSHA datasets</span>
						<span class="suggestion-arrow">→</span>
					</button>
					<button
						class="suggestion"
						onclick={() => setSuggestion('What fields are in the inspections dataset?')}
					>
						<span class="suggestion-text">What fields are in the inspections dataset?</span>
						<span class="suggestion-arrow">→</span>
					</button>
					<button
						class="suggestion"
						onclick={() => setSuggestion('Query the last 10 OSHA inspections')}
					>
						<span class="suggestion-text">Query the last 10 OSHA inspections</span>
						<span class="suggestion-arrow">→</span>
					</button>
				</div>
			</div>
		{:else}
			{#each $chatStore.messages as message (message.id)}
				<ChatMessage {message} isStreaming={$chatStore.isStreaming && message === $chatStore.messages[$chatStore.messages.length - 1] && message.role === 'assistant'} />
			{/each}
		{/if}

		{#if statusMessage}
			<div class="status-wrapper">
				<div class="status">
					<div class="status-spinner"></div>
					<span>{statusMessage}</span>
				</div>
			</div>
		{/if}
	</div>

	<div class="input-wrapper">
		<div class="input-container">
			<textarea
				bind:value={input}
				onkeypress={handleKeypress}
				placeholder="Message DOL Assistant..."
				disabled={$chatStore.isStreaming}
				rows="1"
			></textarea>
			<button
				onclick={sendMessage}
				disabled={$chatStore.isStreaming || !input.trim()}
				class="send-button"
				aria-label="Send message"
				type="button"
			>
				{#if $chatStore.isStreaming}
					<div class="button-spinner"></div>
				{:else}
					<svg
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						xmlns="http://www.w3.org/2000/svg"
					>
						<path
							d="M22 2L11 13"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
						<path
							d="M22 2L15 22L11 13L2 9L22 2Z"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</svg>
				{/if}
			</button>
		</div>
		<p class="disclaimer">AI can make mistakes. Verify important information!</p>
	</div>
</div>

<style>
	.chat-container {
		height: 100vh;
		display: flex;
		flex-direction: column;
		background: var(--bg-primary);
	}

	.messages {
		flex: 1;
		overflow-y: auto;
		padding: 0;
	}

	.welcome {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: calc(100vh - 160px);
		padding: 2rem;
	}

	.welcome-content {
		text-align: center;
		margin-bottom: 3rem;
	}

	.welcome h1 {
		font-size: 1.75rem;
		font-weight: 600;
		margin: 0 0 0.5rem;
		color: var(--text-primary);
	}

	.welcome p {
		color: var(--text-secondary);
		margin: 0;
		font-size: 1rem;
	}

	.suggestions {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		width: 100%;
		max-width: 480px;
	}

	.suggestion {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 1rem 1.25rem;
		background: transparent;
		border: 1px solid var(--border);
		border-radius: 12px;
		color: var(--text-primary);
		cursor: pointer;
		transition: all var(--transition-fast);
		font-size: 0.9375rem;
		text-align: left;
	}

	.suggestion:hover {
		background: var(--bg-secondary);
		border-color: var(--text-muted);
	}

	.suggestion-text {
		flex: 1;
	}

	.suggestion-arrow {
		color: var(--text-muted);
		font-size: 1.25rem;
		transition: transform var(--transition-fast);
	}

	.suggestion:hover .suggestion-arrow {
		transform: translateX(4px);
		color: var(--text-secondary);
	}

	.status-wrapper {
		max-width: var(--content-max-width);
		margin: 0 auto;
		padding: 0 1.5rem 1.5rem;
	}

	.status {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.875rem 1rem;
		background: var(--bg-secondary);
		border-radius: 8px;
		font-size: 0.875rem;
		color: var(--text-secondary);
	}

	.status-spinner {
		width: 14px;
		height: 14px;
		border: 2px solid var(--border);
		border-top-color: var(--accent);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
		flex-shrink: 0;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.input-wrapper {
		padding: 1rem 1.5rem 1.5rem;
		background: var(--bg-primary);
	}

	.input-container {
		max-width: var(--content-max-width);
		margin: 0 auto;
		display: flex;
		align-items: flex-end;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		background: var(--bg-input);
		border: 1px solid var(--border);
		border-radius: 1.5rem;
		transition: border-color var(--transition-fast);
	}

	.input-container:focus-within {
		border-color: var(--text-muted);
	}

	textarea {
		flex: 1;
		padding: 0.5rem 0;
		background: transparent;
		border: none;
		font-family: inherit;
		font-size: 1rem;
		color: var(--text-primary);
		resize: none;
		line-height: 1.5;
		max-height: 200px;
	}

	textarea::placeholder {
		color: var(--text-muted);
	}

	textarea:focus {
		outline: none;
	}

	textarea:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.send-button {
		width: 36px;
		height: 36px;
		padding: 0;
		background: var(--accent);
		color: white;
		border: none;
		border-radius: 50%;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all var(--transition-fast);
		flex-shrink: 0;
	}

	.send-button:hover:not(:disabled) {
		background: var(--accent-hover);
	}

	.send-button:disabled {
		background: var(--text-muted);
		cursor: not-allowed;
		opacity: 0.5;
	}

	.send-button svg {
		width: 18px;
		height: 18px;
	}

	.button-spinner {
		width: 18px;
		height: 18px;
		border: 2px solid rgba(255, 255, 255, 0.3);
		border-top-color: white;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	.disclaimer {
		text-align: center;
		font-size: 0.75rem;
		color: var(--text-muted);
		margin: 0.75rem 0 0;
	}
</style>
