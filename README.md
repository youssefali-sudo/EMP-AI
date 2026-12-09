# EMP AI

A multimodal AI workspace for thinking, creating, and exploring.

## Stack
- Next.js App Router + TypeScript
- OpenAI Responses API (server-side)
- Responsive white / aurora-blue visual identity

## Environment variables
- `OPENAI_API_KEY` — required; keep this secret on the server.
- `OPENAI_MODEL` — optional; defaults to `gpt-5-mini`.

## Local development
1. Install dependencies: `npm install`
2. Create `.env.local` and add `OPENAI_API_KEY=your_key`
3. Optionally set `OPENAI_MODEL=gpt-5-mini`
4. Run `npm run dev`

## Deployment
Add `OPENAI_API_KEY` to Vercel → Project Settings → Environment Variables, then redeploy. Never expose the key in client-side code.

## Current MVP scope
- Responsive workspace shell and chat composer
- Starter prompt cards
- Server-side text generation through OpenAI Responses API
- Image/file input, persistent accounts, conversation history, audio, and native mobile builds remain follow-up milestones.
