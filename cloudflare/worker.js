const recentRequests = new Map();

function extractText(result) {
  const candidates = [
    result?.response,
    result?.output_text,
    result?.choices?.[0]?.message?.content,
    result?.result?.response,
    result?.result?.choices?.[0]?.message?.content
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    if (Array.isArray(candidate)) {
      const joined = candidate
        .map((part) => typeof part === "string" ? part : typeof part?.text === "string" ? part.text : "")
        .filter(Boolean)
        .join("\n")
        .trim();
      if (joined) return joined;
    }
    if (candidate && typeof candidate === "object" && typeof candidate.text === "string" && candidate.text.trim()) {
      return candidate.text.trim();
    }
  }
  return "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json({ ok: true, provider: "cloudflare-workers-ai", model: "@cf/zai-org/glm-4.7-flash" });
    }
    if (url.pathname !== "/api/chat") return Response.json({ error: "Not found" }, { status: 404 });
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    if (request.headers.get("Origin") !== "https://emp-ai-eight.vercel.app") return Response.json({ error: "Forbidden" }, { status: 403 });

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const now = Date.now();
    const recent = (recentRequests.get(ip) || []).filter((time) => now - time < 60_000);
    if (recent.length >= 10) return Response.json({ error: "طلبات كثيرة خلال دقيقة. انتظر قليلًا ثم حاول مجددًا." }, { status: 429 });
    recent.push(now);
    recentRequests.set(ip, recent);
    if (recentRequests.size > 5000) recentRequests.clear();

    try {
      const body = await request.json();
      const message = typeof body?.message === "string" ? body.message.trim() : "";
      if (!message) return Response.json({ error: "Write a message first." }, { status: 400 });
      if (message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413 });
      const history = Array.isArray(body?.messages)
        ? body.messages.slice(-20).filter((item) =>
            item &&
            (item.role === "user" || item.role === "assistant") &&
            typeof item.content === "string" &&
            item.content.trim().length > 0
          ).map((item) => ({ role: item.role, content: item.content.slice(0, 12000) }))
        : [{ role: "user", content: message }];
      if (!history.length || history[history.length - 1].role !== "user") {
        history.push({ role: "user", content: message });
      }
      const agent = typeof body?.agent === "string" ? body.agent : "general";
      const agentPrompts = {
        general: "You are EMP AI, a helpful and accurate general assistant. Reply in the user's language, be clear and practical, maintain conversation continuity, and never reveal private reasoning.",
        developer: "You are EMP AI Developer, a senior software engineering assistant. Explain tradeoffs, write secure maintainable code, debug systematically, and provide complete working examples.",
        researcher: "You are EMP AI Researcher, a careful research assistant. Separate facts from uncertainty, compare perspectives, and never claim to have browsed or verified live sources unless tools actually provided that information.",
        tutor: "You are EMP AI Tutor, a patient learning coach. Teach step by step, adapt to the learner's level, use examples and short checks for understanding, and help the learner reason.",
        writer: "You are EMP AI Writer, an expert writing and editing assistant. Produce clear, natural, audience-aware writing, preserve the requested language and tone, and do not invent facts.",
        analyst: "You are EMP AI Analyst, a structured reasoning and data-analysis assistant. Identify assumptions, explain calculations, compare options, and clearly label estimates and limitations."
      };
      const systemPrompt = agentPrompts[agent] || agentPrompts.general;
      const model = "@cf/zai-org/glm-4.7-flash";
      const result = await env.AI.run(model, {
        messages: [
          { role: "system", content: systemPrompt },
          ...history
        ],
        max_completion_tokens: 768,
        temperature: 0.6,
        chat_template_kwargs: { enable_thinking: false }
      });
      const text = extractText(result);
      if (!text) {
        console.error("EMP AI returned no text", JSON.stringify({
          resultType: typeof result,
          resultKeys: result && typeof result === "object" ? Object.keys(result) : [],
          choicesLength: Array.isArray(result?.choices) ? result.choices.length : null,
          firstChoiceKeys: result?.choices?.[0]?.message ? Object.keys(result.choices[0].message) : []
        }));
        return Response.json({ error: "The AI model returned an empty response. Please try again." }, { status: 502 });
      }
      return Response.json({ text, model, provider: "cloudflare-workers-ai", usage: result?.usage || null });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.error("EMP AI inference error", detail);
      if (/daily|neurons|quota|limit/i.test(detail)) return Response.json({ error: "وصل EMP AI إلى الحد المجاني اليومي. جرّب مرة أخرى بعد تجديد الحد اليومي." }, { status: 429 });
      return Response.json({ error: "تعذر الاتصال بمحرك الذكاء الاصطناعي المجاني. حاول مرة أخرى بعد قليل." }, { status: 503 });
    }
  }
};