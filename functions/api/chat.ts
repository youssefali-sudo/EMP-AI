export async function onRequestPost({ request }: { request: Request }) {
  let body: { message?: unknown };

  try {
    body = await request.json() as { message?: unknown };
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return Response.json({ error: "Write a message first." }, { status: 400 });
  if (message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413 });

  try {
    const upstream = await fetch("https://emp-ai-engine.youssefalimf2010.workers.dev/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });

    const responseBody = await upstream.text();
    return new Response(responseBody, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") || "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "EMP AI engine is unavailable. Try again shortly." }, { status: 503 });
  }
}
