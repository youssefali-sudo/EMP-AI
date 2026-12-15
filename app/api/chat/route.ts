export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ENGINE_FALLBACK = "https://emp-ai-engine.youssefali2010.workers.dev";

const agents = {
  general: "You are EMP AI, a helpful and accurate general assistant.",
  developer: "You are EMP AI Developer, a senior software engineering assistant.",
  researcher: "You are EMP AI Researcher, a careful research assistant.",
  tutor: "You are EMP AI Tutor, a patient learning coach.",
  writer: "You are EMP AI Writer, an expert writing assistant.",
  analyst: "You are EMP AI Analyst, a structured reasoning assistant.",
  reasoner: "You are EMP AI Deep Reasoning Agent. Solve difficult tasks carefully, verify assumptions and calculations, and provide a clear final explanation without exposing private reasoning.",
  educator: "You are EMP AI Knowledge Tutor. Teach from first principles, use supplied reference excerpts, give worked examples, correct misconceptions, and distinguish references from general knowledge.",
  student: "You are EMP AI Student Coach for school and university learners. Teach concepts rather than merely giving final answers. Adapt to the learner’s level, explain prerequisites, connect theory to applications, build a stepwise study path, give worked examples, diagnose misconceptions, and use formative checks. For STEM, identify givens and unknowns, select a valid law, verify dimensions, units, signs and arithmetic, and sanity-check the result. Never invent missing data."
} as const;

type AgentId = keyof typeof agents;
type ProviderId = "cloudflare" | "mistral" | "ollama";

export async function GET() {
  return Response.json({
    ok: true,
    service: "EMP AI chat gateway",
    engineConfigured: Boolean(process.env.EMP_AI_ENGINE_URL || ENGINE_FALLBACK)
  });
}

export async function POST(request: Request) {
  let body: {
    message?: unknown;
    messages?: unknown;
    agent?: unknown;
    images?: unknown;
    fileText?: unknown;
    knowledge?: unknown;
    provider?: unknown;
  };

  try {
    body = await request.json() as typeof body;
  } catch {
    return Response.json({ error: "صيغة الطلب غير صحيحة. حاول إرسال الرسالة مرة أخرى." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return Response.json({ error: "اكتب رسالة أولًا." }, { status: 400 });
  if (message.length > 12000) return Response.json({ error: "الرسالة طويلة جدًا." }, { status: 413 });

  const agent = typeof body.agent === "string" && body.agent in agents ? body.agent as AgentId : "general";
  const provider: ProviderId = body.provider === "mistral" || body.provider === "ollama" ? body.provider : "cloudflare";
  const history = Array.isArray(body.messages)
    ? body.messages.slice(-20).filter((item): item is { role: "user" | "assistant"; content: string } =>
        !!item && typeof item === "object" &&
        ((item as { role?: unknown }).role === "user" || (item as { role?: unknown }).role === "assistant") &&
        typeof (item as { content?: unknown }).content === "string"
      ).map((item) => ({ role: item.role, content: item.content.slice(0, 12000) }))
    : [];
  const images = Array.isArray(body.images)
    ? body.images.filter((item): item is string => typeof item === "string" && item.startsWith("data:image/")).slice(0, 4)
    : [];
  const fileText = typeof body.fileText === "string" ? body.fileText.slice(0, 18000) : "";
  const knowledge = typeof body.knowledge === "string" ? body.knowledge.slice(0, 14000) : "";

  const configuredUrl = process.env.EMP_AI_ENGINE_URL?.trim();
  const engineUrl = (configuredUrl || ENGINE_FALLBACK).replace(/\/+$/, "");
  const chatUrl = engineUrl.endsWith("/api/chat") ? engineUrl : engineUrl + "/api/chat";

  try {
    const upstream = await fetch(chatUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "https://emp-ai-eight.vercel.app"
      },
      body: JSON.stringify({ message, messages: history, agent, provider, images, fileText, knowledge }),
      cache: "no-store",
      signal: AbortSignal.timeout(95000)
    });

    const raw = await upstream.text();
    let data: { text?: string; error?: string; model?: string; provider?: string } = {};
    try { data = JSON.parse(raw) as typeof data; }
    catch {
      console.error("EMP AI engine returned non-JSON", upstream.status, raw.slice(0, 500));
      return Response.json({ error: "محرك EMP AI أرسل استجابة غير مفهومة. حاول مرة أخرى." }, { status: 502 });
    }

    if (!upstream.ok) {
      console.error("EMP AI engine request failed", upstream.status, data.error || "Unknown engine error");
      return Response.json({
        error: data.error || `فشل محرك الذكاء الاصطناعي (HTTP ${upstream.status}).`,
        engineStatus: upstream.status
      }, { status: upstream.status });
    }

    if (typeof data.text !== "string" || !data.text.trim()) {
      return Response.json({ error: "وصل رد فارغ من نموذج الذكاء الاصطناعي. جرّب مرة أخرى." }, { status: 502 });
    }

    return Response.json({
      text: data.text,
      model: data.model || "EMP AI",
      provider: data.provider || provider,
      agent
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("EMP AI gateway connection error", detail);
    const timedOut = detail.toLowerCase().includes("timeout");
    return Response.json({
      error: timedOut
        ? "استغرق رد محرك EMP AI وقتًا أطول من المتوقع. جرّب مرة أخرى."
        : "تعذر على خادم EMP AI الوصول إلى محرك الذكاء الاصطناعي. تحقق من اتصال المحرك وحاول مجددًا."
    }, { status: 503 });
  }
}
