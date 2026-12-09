import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type ChatBody = { message?: unknown };

function getText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatBody;
    const message = getText(body?.message);

    if (!message) {
      return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    }
    if (message.length > 12000) {
      return NextResponse.json({ error: "Message is too long. Keep it under 12,000 characters." }, { status: 413 });
    }

    const provider = (process.env.AI_PROVIDER || "ollama").toLowerCase();
    const baseUrl = (process.env.AI_BASE_URL || "http://127.0.0.1:11434").replace(/\/+$/, "");
    const model = process.env.AI_MODEL || (provider === "ollama" ? "qwen2.5:3b" : "local-model");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55_000);

    try {
      if (provider === "ollama") {
        const response = await fetch(`${baseUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            stream: false,
            messages: [
              {
                role: "system",
                content: "You are EMP AI, an independent assistant. Be accurate, clear, helpful, and respond in the user's language."
              },
              { role: "user", content: message }
            ]
          }),
          signal: controller.signal
        });

        if (!response.ok) {
          console.error("EMP AI Ollama response:", response.status, await response.text());
          return NextResponse.json(
            { error: "The EMP AI model server rejected the request. Check the model name and Ollama server." },
            { status: 502 }
          );
        }

        const data = await response.json();
        const text = getText(data?.message?.content);
        if (!text) {
          return NextResponse.json({ error: "The model server returned an empty response." }, { status: 502 });
        }
        return NextResponse.json({ text, model, provider: "ollama" });
      }

      if (provider === "openai-compatible") {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        const token = process.env.AI_API_TOKEN;
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "system",
                content: "You are EMP AI, an independent assistant. Be accurate, clear, helpful, and respond in the user's language."
              },
              { role: "user", content: message }
            ],
            stream: false
          }),
          signal: controller.signal
        });

        if (!response.ok) {
          console.error("EMP AI compatible model response:", response.status, await response.text());
          return NextResponse.json(
            { error: "The configured AI engine rejected the request. Check its URL, model, and optional token." },
            { status: 502 }
          );
        }

        const data = await response.json();
        const text = getText(data?.choices?.[0]?.message?.content);
        if (!text) {
          return NextResponse.json({ error: "The model server returned an empty response." }, { status: 502 });
        }
        return NextResponse.json({ text, model, provider: "openai-compatible" });
      }

      return NextResponse.json(
        { error: "Unsupported AI_PROVIDER. Use 'ollama' or 'openai-compatible'." },
        { status: 503 }
      );
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    console.error("EMP AI engine error:", error);
    const message = error instanceof Error && error.name === "AbortError"
      ? "The AI model took too long to respond. Try again."
      : "EMP AI cannot reach its model server. Connect a reachable Ollama or compatible model server, then try again.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
