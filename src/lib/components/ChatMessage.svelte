<script lang="ts">
	import type { Message } from '$lib/types';
	import { marked } from 'marked';

	interface Props {
		message: Message;
		isStreaming?: boolean;
	}

	let { message, isStreaming = false }: Props = $props();

	// Simple markdown rendering with preprocessing to fix missing newlines
	const preprocessedContent = $derived.by(() => {
		if (!message.content) return '';

		// Fix markdown syntax that might be missing newlines
		let content = message.content;

		// Add newline before headings if missing (e.g., "text.## Heading" -> "text.\n## Heading")
		content = content.replace(/([^\n])(#{1,6}\s)/g, '$1\n$2');

		return content;
	});

	const html = $derived(
		preprocessedContent ? marked.parse(preprocessedContent, { breaks: true, gfm: true }) : ''
	);
</script>

<div class="message {message.role}">
	<div class="message-content">
		{#if message.role === 'assistant'}
			<div class="content">
				{@html html}
				{#if isStreaming}
					<span class="cursor"></span>
				{/if}
			</div>
		{:else}
			<div class="content user-content">
				<p>{message.content}</p>
			</div>
		{/if}
	</div>
</div>

<style>
	.message {
		padding: 1.5rem 0;
	}

	.message.user {
		background: transparent;
	}

	.message.assistant {
		background: transparent;
	}

	.message-content {
		max-width: var(--content-max-width);
		margin: 0 auto;
		padding: 0 1.5rem;
		display: flex;
		gap: 1.25rem;
	}

	.message.user .message-content {
		justify-content: flex-end;
	}

	.content {
		flex: 1;
		min-width: 0;
		max-width: 100%;
	}

	.user-content {
		flex: none;
		max-width: 85%;
	}

	.user-content p {
		margin: 0;
		background: var(--bg-secondary);
		padding: 0.875rem 1.25rem;
		border-radius: 1.5rem;
		white-space: pre-wrap;
		word-wrap: break-word;
		display: inline-block;
	}

	.content :global(p) {
		margin: 0 0 1em;
	}

	.content :global(p:last-child) {
		margin-bottom: 0;
	}

	.content :global(code) {
		background: var(--bg-secondary);
		padding: 0.125rem 0.375rem;
		border-radius: 4px;
		font-size: 0.875em;
		font-family: 'SF Mono', Monaco, 'Cascadia Code', 'Roboto Mono', Consolas, 'Courier New',
			monospace;
	}

	.content :global(pre) {
		background: var(--bg-secondary);
		padding: 1rem;
		border-radius: 8px;
		overflow-x: auto;
		margin: 0.5em 0;
	}

	.content :global(pre code) {
		background: none;
		padding: 0;
	}

	.content :global(ul),
	.content :global(ol) {
		margin: 0.5em 0;
		padding-left: 1.5em;
	}

	.content :global(li) {
		margin: 0.25em 0;
	}

	.content :global(strong) {
		font-weight: 600;
	}

	.content :global(a) {
		color: var(--accent);
		text-decoration: underline;
	}

	.content :global(h1),
	.content :global(h2),
	.content :global(h3),
	.content :global(h4),
	.content :global(h5),
	.content :global(h6) {
		margin: 1em 0 0.5em;
		font-weight: 600;
		line-height: 1.3;
	}

	.content :global(h1) {
		font-size: 1.5em;
	}

	.content :global(h2) {
		font-size: 1.3em;
	}

	.content :global(h3) {
		font-size: 1.1em;
	}

	.cursor {
		display: inline-block;
		width: 2px;
		height: 1em;
		background: var(--text-primary);
		margin-left: 2px;
		animation: blink 1s step-end infinite;
		vertical-align: text-bottom;
	}

	@keyframes blink {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0;
		}
	}
</style>
