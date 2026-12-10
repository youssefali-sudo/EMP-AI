export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { message?: unknown };

  try {
    body = await request.json() as { message?: unknown };
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return Response.json({ error: "Write a message first." }, { status: 400 });
  if (message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413 });

  const apiKey = process.env.OLLAMA_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "EMP AI is not configured yet. Add OLLAMA_API_KEY in Vercel project settings." }, { status: 503 });
  }

  try {
    const upstream = await fetch("https://ollama.com/api/chat", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || "qwen3:8b",
        messages: [{ role: "user", content: message }],
        stream: false,
      }),
      cache: "no-store",
    });

    const data = await upstream.json() as {
      message?: { content?: string };
      error?: string;
    };

    if (!upstream.ok) {
      return Response.json(
        { error: data.error || "The AI provider could not complete this request." },
        { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 },
      );
    }

    return Response.json({
      text: data.message?.content || "No response received.",
      model: process.env.OLLAMA_MODEL || "qwen3:8b",
      provider: "ollama-cloud",
    });
  } catch {
    return Response.json({ error: "EMP AI could not reach its AI provider. Try again shortly." }, { status: 503 });
  }
}
