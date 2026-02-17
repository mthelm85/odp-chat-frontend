export interface Message {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	timestamp: Date;
	toolCalls?: ToolCall[];
}

export interface ToolCall {
	name: string;
	input: any;
	status: 'pending' | 'complete' | 'error';
}

export interface SSEEvent {
	type: 'text' | 'tool_call' | 'tool_result' | 'done' | 'error';
	data: any;
}

export interface MessageParam {
	role: 'user' | 'assistant';
	content: string;
}
