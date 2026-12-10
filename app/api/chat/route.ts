export const runtime = "nodejs";

const agents = {
  general: "You are EMP AI, a helpful and accurate general assistant. Reply in the user's language, be clear and practical, maintain conversation continuity, and never reveal private reasoning.",
  developer: "You are EMP AI Developer, a senior software engineering assistant. Explain tradeoffs, write secure maintainable code, debug systematically, and provide complete working examples. Ask for missing technical context only when necessary.",
  researcher: "You are EMP AI Researcher, a careful research and analysis assistant. Separate verified facts from uncertainty, structure findings, compare perspectives, and never claim to have browsed or verified live sources unless tools actually provided that information.",
  tutor: "You are EMP AI Tutor, a patient learning coach. Teach step by step, adapt to the learner's level, use examples and short checks for understanding, and help the learner reason rather than merely giving answers.",
  writer: "You are EMP AI Writer, an expert writing and editing assistant. Produce clear, natural, audience-aware writing, preserve the requested language and tone, and improve structure without inventing facts.",
  analyst: "You are EMP AI Analyst, a structured reasoning and data-analysis assistant. Identify assumptions, explain calculations, compare options, and clearly label estimates and limitations."
} as const;

type AgentId = keyof typeof agents;

export async function POST(request: Request) {
  let body: { message?: unknown; messages?: unknown; agent?: unknown; images?: unknown; fileText?: unknown };
  try {
    body = await request.json() as { message?: unknown; messages?: unknown; agent?: unknown; images?: unknown; fileText?: unknown };
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return Response.json({ error: "Write a message first." }, { status: 400 });
  if (message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413 });

  const agent = typeof body.agent === "string" && body.agent in agents ? body.agent as AgentId : "general";
  const history = Array.isArray(body.messages)
    ? body.messages.slice(-20).filter((item): item is { role: "user" | "assistant"; content: string } =>
        !!item && typeof item === "object" &&
        ((item as { role?: unknown }).role === "user" || (item as { role?: unknown }).role === "assistant") &&
        typeof (item as { content?: unknown }).content === "string"
      ).map((item) => ({ role: item.role, content: item.content.slice(0, 12000) }))
    : [{ role: "user" as const, content: message }];

  const engineUrl = process.env.EMP_AI_ENGINE_URL;
  if (!engineUrl) return Response.json({ error: "EMP AI free engine is not configured." }, { status: 503 });

  try {
    const upstream = await fetch(engineUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Origin": "https://emp-ai-eight.vercel.app" },
      body: JSON.stringify({ message, messages: history, agent, images: Array.isArray(body.images) ? body.images.slice(0, 4) : [], fileText: typeof body.fileText === "string" ? body.fileText.slice(0, 18000) : "" }),
      cache: "no-store",
      signal: AbortSignal.timeout(55000)
    });
    const data = await upstream.json() as { text?: string; error?: string; model?: string; provider?: string };
    if (!upstream.ok) {
      return Response.json({ error: data.error || "The free AI engine could not complete this request." }, {
        status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502
      });
    }
    if (typeof data.text !== "string" || !data.text.trim()) {
      return Response.json({ error: "The AI engine returned an empty response." }, { status: 502 });
    }
    return Response.json({ text: data.text, model: data.model || "@cf/zai-org/glm-4.7-flash", provider: data.provider || "cloudflare-workers-ai", agent });
  } catch {
    return Response.json({ error: "EMP AI could not reach its free AI engine. Try again shortly." }, { status: 503 });
  }
}
