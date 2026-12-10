export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { message?: unknown; messages?: unknown };

  try {
    body = await request.json() as { message?: unknown };
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return Response.json({ error: "Write a message first." }, { status: 400 });
  if (message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413 });

  const history = Array.isArray(body.messages) ? body.messages.slice(-20).filter((item): item is { role: "user" | "assistant"; content: string } => !!item && typeof item === "object" && ((item as { role?: unknown }).role === "user" || (item as { role?: unknown }).role === "assistant") && typeof (item as { content?: unknown }).content === "string").map((item) => ({ role: item.role, content: item.content.slice(0, 12000) })) : [{ role: "user" as const, content: message }];

  const engineUrl = process.env.EMP_AI_ENGINE_URL;
  if (!engineUrl) return Response.json({ error: "EMP AI free engine is not configured." }, { status: 503 });

  try {
    const upstream = await fetch(engineUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "https://emp-ai-eight.vercel.app"
      },
      body: JSON.stringify({ message, messages: history }),
      cache: "no-store",
      signal: AbortSignal.timeout(55000)
    });

    const data = await upstream.json() as { text?: string; error?: string; model?: string; provider?: string };
    if (!upstream.ok) {
      return Response.json(
        { error: data.error || "The free AI engine could not complete this request." },
        { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 }
      );
    }
    if (typeof data.text !== "string" || !data.text.trim()) {
      return Response.json({ error: "The AI engine returned an empty response." }, { status: 502 });
    }

    return Response.json({
      text: data.text,
      model: data.model || "@cf/zai-org/glm-4.7-flash",
      provider: data.provider || "cloudflare-workers-ai"
    });
  } catch {
    return Response.json({ error: "EMP AI could not reach its free AI engine. Try again shortly." }, { status: 503 });
  }
}
