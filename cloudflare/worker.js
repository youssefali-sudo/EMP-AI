export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(request.url);
    if (url.pathname !== "/api/chat") return new Response("EMP AI Engine", { headers: cors });
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
    try {
      const body = await request.json();
      const message = typeof body?.message === "string" ? body.message.trim() : "";
      if (!message) return Response.json({ error: "Write a message first." }, { status: 400, headers: cors });
      if (message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413, headers: cors });
      if (!env.OLLAMA_API_KEY) return Response.json({ error: "Ollama Cloud is not connected yet. Add OLLAMA_API_KEY as a Worker secret." }, { status: 503, headers: cors });
      const model = env.OLLAMA_MODEL || "qwen3:8b";
      const upstream = await fetch("https://ollama.com/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${env.OLLAMA_API_KEY}` },
        body: JSON.stringify({
          model, stream: false,
          messages: [
            { role: "system", content: "You are EMP AI, an independent assistant. Be accurate, clear, helpful, and respond in the user's language." },
            { role: "user", content: message }
          ]
        }),
        signal: AbortSignal.timeout(55000)
      });
      if (!upstream.ok) {
        const detail = await upstream.text();
        console.error("Ollama Cloud error", upstream.status, detail.slice(0, 500));
        return Response.json({ error: "The configured Ollama model rejected the request. Check the model and Cloud API access." }, { status: 502, headers: cors });
      }
      const data = await upstream.json();
      const text = data?.message?.content;
      if (typeof text !== "string" || !text.trim()) return Response.json({ error: "The model returned an empty response." }, { status: 502, headers: cors });
      return Response.json({ text, model, provider: "ollama-cloud" }, { headers: cors });
    } catch (error) {
      console.error("EMP AI request failed", error);
      return Response.json({ error: "EMP AI could not reach the model. Try again shortly." }, { status: 503, headers: cors });
    }
  }
};