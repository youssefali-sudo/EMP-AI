const recentRequests = new Map();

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
      const model = "@cf/zai-org/glm-4.7-flash";
      const result = await env.AI.run(model, {
        messages: [
          { role: "system", content: "You are EMP AI, a helpful and accurate assistant. Reply in the user's language. Be clear and practical. Use the previous messages as context and maintain continuity. Do not reveal private reasoning." },
          ...history
        ],
        max_tokens: 768,
        temperature: 0.6
      });
      const text = result?.response || result?.choices?.[0]?.message?.content || result?.result?.response;
      if (typeof text !== "string" || !text.trim()) return Response.json({ error: "The AI model returned an empty response. Please try again." }, { status: 502 });
      return Response.json({ text, model, provider: "cloudflare-workers-ai", usage: result?.usage || null });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.error("EMP AI inference error", detail);
      if (/daily|neurons|quota|limit/i.test(detail)) return Response.json({ error: "وصل EMP AI إلى الحد المجاني اليومي. جرّب مرة أخرى بعد تجديد الحد اليومي." }, { status: 429 });
      return Response.json({ error: "تعذر الاتصال بمحرك الذكاء الاصطناعي المجاني. حاول مرة أخرى بعد قليل." }, { status: 503 });
    }
  }
};