# EMP AI

A multimodal AI workspace for thinking, creating, and exploring.

## Stack
- Next.js App Router + TypeScript
- Google Gemini API (server-side)
- Responsive white / aurora-blue visual identity

## Local development
1. Install dependencies: `npm install`
2. Create `.env.local` and add `GEMINI_API_KEY=your_key`
3. Run `npm run dev`

## Deployment
Deploy on Vercel and add `GEMINI_API_KEY` to Project Environment Variables. Never expose the key in client-side code.

## Current MVP scope
- Responsive workspace shell and chat composer
- Starter prompt cards
- Server-side text generation endpoint
- Multimodal upload, persistent accounts, and native mobile builds are planned follow-up milestones.
