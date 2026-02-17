# DOL Open Data Portal - Svelte Frontend Development Plan

## Project Overview
Build a Svelte + TypeScript frontend that connects to the DOL Open Data Portal backend. The frontend should display a chat interface that streams responses from Claude via Server-Sent Events (SSE) and shows tool execution in real-time.

## Tech Stack
- **Framework**: SvelteKit (latest)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Build**: Vite (comes with SvelteKit)
- **HTTP Client**: Native fetch + EventSource for SSE

## Project Setup

### 1. Initialize SvelteKit Project
```bash
cd ..
npm create svelte@latest odp-chat-frontend
# Choose: Skeleton project, TypeScript, Prettier, ESLint
cd odp-chat-frontend
npm install
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### 2. Project Structure
```
odp-chat-frontend/
├── src/
│   ├── lib/
│   │   ├── components/
│   │   │   ├── ChatMessage.svelte      # Single message component
│   │   │   ├── ChatInput.svelte        # Input field + send button
│   │   │   ├── ToolCallIndicator.svelte # Shows tool execution
│   │   │   └── MessageList.svelte      # Scrollable message container
│   │   ├── stores/
│   │   │   └── chat.ts                 # Chat state management (Svelte store)
│   │   ├── services/
│   │   │   └── api.ts                  # Backend API client
│   │   └── types.ts                    # TypeScript interfaces
│   ├── routes/
│   │   └── +page.svelte                # Main chat page
│   └── app.css                         # Tailwind imports
├── .env.example
└── svelte.config.js
```

## Core Features

### 1. Types (src/lib/types.ts)
Define these TypeScript interfaces:

```typescript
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
```

### 2. API Service (src/lib/services/api.ts)

**Backend URL**: Use environment variable VITE_API_URL (default: http://localhost:3000)

**Implement two functions**:

#### sendMessage(message: string, history: Message[]): EventSource
- POST to /chat endpoint
- Convert Message[] to backend MessageParam[] format (role + content)
- Return EventSource that emits SSE events
- Handle connection errors

#### checkHealth(): Promise<boolean>
- GET /health endpoint
- Return true if backend is available

### 3. Chat Store (src/lib/stores/chat.ts)

Use Svelte writable store to manage:
- messages: Message[] - All chat messages
- isStreaming: boolean - Whether actively receiving a response
- currentToolCalls: ToolCall[] - Tools being executed in current response

**Store methods**:
- addUserMessage(content: string) - Add user message to history
- startAssistantMessage() - Create empty assistant message
- appendText(delta: string) - Append text to current assistant message
- addToolCall(name: string, input: any) - Add tool execution indicator
- markToolComplete(name: string) - Update tool status
- reset() - Clear all messages

### 4. Components

#### ChatMessage.svelte
Props: message: Message, isStreaming: boolean

Display:
- User messages: Right-aligned, blue background
- Assistant messages: Left-aligned, gray background
- Show tool call indicators with name and status
- Streaming cursor indicator for active assistant message

#### ToolCallIndicator.svelte
Props: toolCall: ToolCall

Display:
- Tool name with icon
- Status indicator (loading spinner, checkmark, or error)
- Collapsed view of input parameters (expandable)

#### ChatInput.svelte
Props: onSend: (message: string) => void, disabled: boolean

Features:
- Textarea with auto-resize (max 4 rows)
- Send button (disabled while streaming)
- Enter to send, Shift+Enter for new line
- Character count (max 2000 chars)
- Clear input after sending

#### MessageList.svelte
Props: messages: Message[], isStreaming: boolean

Features:
- Scrollable container (fixed height)
- Auto-scroll to bottom on new messages
- Loading indicator at top when streaming

### 5. Main Page (src/routes/+page.svelte)

**Layout**:
- Header: "DOL Open Data Portal Assistant"
- Message list (scrollable, fills viewport)
- Input area (fixed at bottom)
- Connection status indicator

**Logic**:
1. On mount, check backend health
2. Subscribe to chat store
3. Handle send message:
   - Add user message to store
   - Call API service
   - Listen to SSE events and update store accordingly
4. Handle SSE events:
   - text: Append to current assistant message
   - tool_call: Add tool indicator
   - tool_result: Mark tool as complete
   - done: Stop streaming
   - error: Show error message
5. Handle off-topic responses (non-SSE JSON response)

### 6. Styling (Tailwind)

Configure app.css with Tailwind directives.

**Color Scheme**:
- Background: gray-50
- User messages: blue-500 background, white text
- Assistant messages: white background, gray-800 text
- Tool indicators: yellow-100 background (pending), green-100 (complete)
- Input: white with border

**Layout**:
- Max width: 4xl (centered)
- Padding: responsive (px-4 on mobile, px-8 on desktop)
- Message bubbles: rounded-lg with shadow

### 7. Environment Configuration

**.env.example**:
```
VITE_API_URL=http://localhost:3000
```

Create .env with actual backend URL.

### 8. Error Handling

Handle these scenarios:
- Backend unavailable (show connection error)
- SSE connection drops (retry logic)
- Off-topic messages (display guardrail message)
- Message too long (validate before sending)
- Network errors (show user-friendly message)

## UX Requirements

1. **Streaming Feedback**: Show text appearing character-by-character
2. **Tool Transparency**: Clearly indicate when tools are being called
3. **Loading States**: Show loading indicators during streaming
4. **Error States**: Clear error messages with retry option
5. **Responsive Design**: Works on mobile and desktop
6. **Accessibility**: Proper ARIA labels, keyboard navigation

## Sample User Flow

1. User types: "Show me OSHA datasets"
2. User clicks Send (or presses Enter)
3. User message appears on right
4. Assistant message appears on left (empty, with cursor)
5. Tool indicator appears: "🔧 list_datasets"
6. Tool completes: "✓ list_datasets"
7. Text streams in: "I found 15 OSHA datasets..."
8. Done indicator, enable input

## Testing Checklist

- [ ] Messages send and receive correctly
- [ ] SSE streaming updates UI in real-time
- [ ] Tool calls display with proper status
- [ ] Off-topic messages show guardrail response
- [ ] Input validation (length, empty messages)
- [ ] Responsive design on mobile/desktop
- [ ] Auto-scroll to newest messages
- [ ] Backend connection status indicator
- [ ] Error handling (network errors, backend down)
- [ ] Message history persists during session

## Optional Enhancements (Future)

- Message history persistence (localStorage)
- Export chat as markdown/JSON
- Code syntax highlighting for data results
- Table view for dataset query results
- Dark mode toggle
- Clear conversation button
- Example prompts/suggestions for new users

## Development Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type check
npm run check
```

## Deployment Notes

For Azure Static Web Apps deployment:
- Build command: npm run build
- Output directory: build
- Set VITE_API_URL environment variable to production backend URL
- Enable CORS on backend for production frontend domain

## Success Criteria

A working frontend where users can:
1. Send messages about DOL datasets
2. See real-time streaming responses
3. Observe tool execution (list_datasets, get_metadata, query_data)
4. Get helpful guardrail messages for off-topic queries
5. View clean, responsive UI on any device
