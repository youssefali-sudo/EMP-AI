import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type ChatBody = { message?: unknown };

function getText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatBody;
    const message = getText(body?.message);
    if (!message) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    if (message.length > 12000) return NextResponse.json({ error: "Message is too long." }, { status: 413 });

    const provider = (process.env.AI_PROVIDER || "cloudflare").toLowerCase();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);

    try {
      if (provider === "cloudflare") {
        const engineUrl = (process.env.EMP_AI_ENGINE_URL || "https://emp-ai-engine.youssefalimf2010.workers.dev").replace(/\/+$/, "");
        const response = await fetch(engineUrl + "/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
          signal: controller.signal
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          return NextResponse.json(
            { error: typeof data?.error === "string" ? data.error : "EMP AI engine is unavailable." },
            { status: response.status === 503 ? 503 : 502 }
          );
        }
        const text = getText(data?.text);
        if (!text) return NextResponse.json({ error: "The model returned an empty response." }, { status: 502 });
        return NextResponse.json({ text, model: data.model || "configured-model", provider: data.provider || "cloudflare" });
      }

      const baseUrl = (process.env.AI_BASE_URL || "http://127.0.0.1:11434").replace(/\/+$/, "");
      const model = process.env.AI_MODEL || (provider === "ollama" ? "qwen2.5:3b" : "local-model");
      if (provider === "ollama") {
        const response = await fetch(baseUrl + "/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model, stream: false,
            messages: [
              { role: "system", content: "You are EMP AI, an independent assistant. Be accurate, clear, helpful, and respond in the user's language." },
              { role: "user", content: message }
            ]
          }),
          signal: controller.signal
        });
        if (!response.ok) return NextResponse.json({ error: "The Ollama model server rejected the request." }, { status: 502 });
        const data = await response.json();
        const text = getText(data?.message?.content);
        if (!text) return NextResponse.json({ error: "The model server returned an empty response." }, { status: 502 });
        return NextResponse.json({ text, model, provider: "ollama" });
      }

      if (provider === "openai-compatible") {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (process.env.AI_API_TOKEN) headers.Authorization = "Bearer " + process.env.AI_API_TOKEN;
        const response = await fetch(baseUrl + "/chat/completions", {
          method: "POST",
          headers,
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: "You are EMP AI, an independent assistant. Be accurate, clear, helpful, and respond in the user's language." },
              { role: "user", content: message }
            ],
            stream: false
          }),
          signal: controller.signal
        });
        if (!response.ok) return NextResponse.json({ error: "The configured AI engine rejected the request." }, { status: 502 });
        const data = await response.json();
        const text = getText(data?.choices?.[0]?.message?.content);
        if (!text) return NextResponse.json({ error: "The model server returned an empty response." }, { status: 502 });
        return NextResponse.json({ text, model, provider: "openai-compatible" });
      }

      return NextResponse.json({ error: "Unsupported AI_PROVIDER. Use cloudflare, ollama, or openai-compatible." }, { status: 503 });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "The AI model took too long to respond. Try again."
      : "EMP AI cannot reach its model server. Check the engine connection and try again.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
