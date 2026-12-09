# EMP AI

An independent AI workspace designed around a replaceable model engine.

## Architecture
- Next.js App Router + TypeScript
- Provider-neutral server-side chat route
- Ollama support for self-hosted open models (no OpenAI API key required)
- OpenAI-compatible endpoint support for other self-hosted or hosted inference servers
- Responsive white / aurora-blue visual identity

## Model engine configuration

### Self-hosted Ollama (recommended independence path)
Set these server-side environment variables:

- `AI_PROVIDER=ollama`
- `AI_BASE_URL=http://YOUR_MODEL_SERVER:11434`
- `AI_MODEL=qwen2.5:3b` (or another model installed on your Ollama server)

The model server must be reachable from the deployed EMP AI backend. The default `127.0.0.1` address only works when Ollama runs in the same machine/container; it does not make a model available to a Vercel deployment.

### Any OpenAI-compatible inference server
- `AI_PROVIDER=openai-compatible`
- `AI_BASE_URL=https://YOUR_INFERENCE_SERVER/v1`
- `AI_MODEL=YOUR_MODEL_NAME`
- `AI_API_TOKEN` is optional and should only be set if that server requires authentication.

No provider credential is required by EMP AI when the chosen self-hosted server is configured for private network access without token authentication.

## Local development
1. Install dependencies: `npm install`
2. Install and start Ollama on the same machine.
3. Download a model in Ollama, for example: `ollama pull qwen2.5:3b`
4. Set `AI_PROVIDER=ollama` and `AI_MODEL=qwen2.5:3b` in `.env.local`.
5. Run `npm run dev`.

## Deployment
Configure `AI_PROVIDER`, `AI_BASE_URL`, and `AI_MODEL` in the deployment environment. The model server must be reachable securely from the backend. Do not expose private model-server credentials in browser code.

## Current MVP scope
- Responsive workspace shell and chat composer
- Starter prompt cards
- Server-side chat through a replaceable model engine
- Ollama and OpenAI-compatible chat endpoints
- Image/file input, persistent accounts, conversation history, audio, and native mobile builds remain follow-up milestones.

## Important
EMP AI owns its application and model-routing layer, but the language model itself is currently an external open model. Training an EMP foundation model from scratch is a separate, much larger research and compute project.
