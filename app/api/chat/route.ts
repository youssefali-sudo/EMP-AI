export const runtime = "nodejs";

const agents = {
  general: "You are EMP AI, a helpful and accurate general assistant.",
  developer: "You are EMP AI Developer, a senior software engineering assistant.",
  researcher: "You are EMP AI Researcher, a careful research assistant.",
  tutor: "You are EMP AI Tutor, a patient learning coach.",
  writer: "You are EMP AI Writer, an expert writing assistant.",
  analyst: "You are EMP AI Analyst, a structured reasoning assistant.",
  reasoner: "You are EMP AI Deep Reasoning Agent. Solve difficult tasks carefully, verify assumptions and calculations, and provide a clear final explanation without exposing private reasoning.",
  educator: "You are EMP AI Knowledge Tutor. Teach from first principles, use supplied reference excerpts, give worked examples, correct misconceptions, and distinguish references from general knowledge."
} as const;

type AgentId = keyof typeof agents;

export async function POST(request: Request) {
  let body: { message?: unknown; messages?: unknown; agent?: unknown; images?: unknown; fileText?: unknown; knowledge?: unknown; provider?: unknown };
  try { body = await request.json() as typeof body; }
  catch { return Response.json({ error: "Invalid request body." }, { status: 400 }); }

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
    : [];
  const images = Array.isArray(body.images) ? body.images.filter((item): item is string => typeof item === "string" && item.startsWith("data:image/")).slice(0, 4) : [];
  const fileText = typeof body.fileText === "string" ? body.fileText.slice(0, 18000) : "";
  const engineUrl = process.env.EMP_AI_ENGINE_URL;
  if (!engineUrl) return Response.json({ error: "EMP AI free engine is not configured." }, { status: 503 });

  try {
    const normalizedEngineUrl = engineUrl.replace(/\/+$/, "");
    const chatUrl = normalizedEngineUrl.endsWith("/api/chat") ? normalizedEngineUrl : normalizedEngineUrl + "/api/chat";
    const upstream = await fetch(chatUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Origin": "https://emp-ai-eight.vercel.app" },
      body: JSON.stringify({ message, messages: history, agent, provider: ["cloudflare", "mistral", "ollama"].includes(String(body.provider)) ? body.provider : "cloudflare", images, fileText, knowledge: typeof body.knowledge === "string" ? body.knowledge.slice(0, 14000) : "" }),
      cache: "no-store",
      signal: AbortSignal.timeout(55000)
    });
    const data = await upstream.json() as { text?: string; error?: string; model?: string; provider?: string };
    if (!upstream.ok) return Response.json({ error: data.error || "The free AI engine could not complete this request." }, { status: upstream.status });
    if (typeof data.text !== "string" || !data.text.trim()) return Response.json({ error: "The AI engine returned an empty response." }, { status: 502 });
    return Response.json({ text: data.text, model: data.model || "unknown", provider: data.provider || "cloudflare-workers-ai", agent });
  } catch {
    return Response.json({ error: "EMP AI could not reach its free AI engine. Try again shortly." }, { status: 503 });
  }
}
