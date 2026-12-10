export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") return Response.json({ ok: true, provider: "cloudflare-workers-ai", model: "@cf/zai-org/glm-4.7-flash" });
    if (url.pathname !== "/api/chat") return Response.json({ error: "Not found" }, { status: 404 });
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });
    if (request.headers.get("Origin") !== "https://emp-ai-eight.vercel.app") return Response.json({ error: "Forbidden" }, { status: 403 });
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const rateKey = new Request("https://emp-ai-rate-limit.invalid/" + encodeURIComponent(ip));
    const cache = caches.default;
    const previous = await cache.match(rateKey);
    const count = previous ? Number(await previous.text()) : 0;
    if (count >= 20) return Response.json({ error: "طلبات كثيرة خلال وقت قصير. انتظر دقيقة ثم حاول مجددًا." }, { status: 429 });
    await cache.put(rateKey, new Response(String(count + 1), { headers: { "Cache-Control": "max-age=60" } }));
    try {
      const body = await request.json();
      const message = typeof body?.message === "string" ? body.message.trim() : "";
      if (!message) return Response.json({ error: "Write a message first." }, { status: 400 });
      if (message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413 });
      const model = "@cf/zai-org/glm-4.7-flash";
      const result = await env.AI.run(model, {
        messages: [
          { role: "system", content: "You are EMP AI, a helpful and accurate assistant. Reply in the user's language. Be clear and practical. Do not reveal private reasoning." },
          { role: "user", content: message }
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
