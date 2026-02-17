# DOL Open Data Portal - Chat Frontend

A Svelte + TypeScript frontend for the DOL Open Data Portal that provides a chat interface for querying Department of Labor datasets using Claude AI.

## Features

- 💬 Real-time streaming chat interface
- 🔧 Tool execution visibility (see when Claude queries datasets)
- 📊 Clean, responsive UI with TailwindCSS
- ⚡ Built with SvelteKit and Vite for fast development
- 🔄 Server-Sent Events (SSE) for streaming responses

## Prerequisites

- Node.js 18+ and npm
- Backend API running (see backend repository)

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Update the `VITE_API_URL` to point to your backend API:

```
VITE_API_URL=http://localhost:3000
```

## Development

Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Build

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Type Checking

Run TypeScript type checking:

```bash
npm run check
```

## Project Structure

```
src/
├── lib/
│   ├── components/        # Svelte components
│   │   ├── ChatMessage.svelte
│   │   ├── ChatInput.svelte
│   │   ├── ToolCallIndicator.svelte
│   │   └── MessageList.svelte
│   ├── stores/           # Svelte stores for state management
│   │   └── chat.ts
│   ├── services/         # API client
│   │   └── api.ts
│   └── types.ts          # TypeScript type definitions
├── routes/               # SvelteKit routes
│   ├── +layout.svelte    # App layout
│   └── +page.svelte      # Main chat page
├── app.css              # Tailwind CSS imports
└── app.html             # HTML template
```

## Usage

1. Start the backend API server
2. Start this frontend with `npm run dev`
3. Open `http://localhost:5173` in your browser
4. Ask questions about DOL datasets!

Example queries:
- "Show me available OSHA datasets"
- "What fields are in the inspections dataset?"
- "Query the last 10 OSHA inspections"

## Technology Stack

- **SvelteKit** - Full-stack framework
- **TypeScript** - Type safety
- **TailwindCSS** - Styling
- **Vite** - Build tool
- **Server-Sent Events** - Real-time streaming

## Deployment

The project is configured with `@sveltejs/adapter-static` for static site deployment.

### Azure Static Web Apps

1. Build command: `npm run build`
2. Output directory: `build`
3. Set environment variable `VITE_API_URL` to your backend API URL
4. Enable CORS on backend for your frontend domain

### Other Static Hosts

The `build` directory contains a complete static site that can be deployed to:
- Vercel
- Netlify
- GitHub Pages
- Any static file hosting service

## Development Notes

- The app runs in SPA mode (client-side only)
- SSE streaming is used for real-time chat updates
- Messages are not persisted (in-memory only during session)
- Backend health check runs on app mount

## License

ISC
