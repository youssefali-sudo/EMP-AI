import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const authorization = request.headers.get("Authorization") || "";
  const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return Response.json({ error: "خدمة تسجيل الدخول غير مضبوطة على الخادم." }, { status: 503 });
  if (!accessToken) return Response.json({ error: "يجب تسجيل الدخول لاستخدام EMP AI." }, { status: 401 });
  const authClient = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(accessToken);
  if (authError || !authData.user) return Response.json({ error: "جلسة الدخول غير صالحة أو انتهت. سجّل الدخول مرة أخرى." }, { status: 401 });
  let body: { audio?: unknown };
  try { body = await request.json() as { audio?: unknown }; }
  catch { return Response.json({ error: "Invalid audio request." }, { status: 400 }); }
  const audio = typeof body.audio === "string" ? body.audio : "";
  if (!audio.startsWith("data:audio/") || audio.length > 12_000_000) {
    return Response.json({ error: "Audio file is invalid or exceeds the upload limit." }, { status: 413 });
  }
  const engineUrl = process.env.EMP_AI_ENGINE_URL;
  if (!engineUrl) return Response.json({ error: "EMP AI engine is not configured." }, { status: 503 });
  try {
    const upstream = await fetch(engineUrl.replace(/\/api\/chat\/?$/, "").replace(/\/$/, "") + "/api/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Origin": "https://emp-ai-eight.vercel.app", "Authorization": request.headers.get("Authorization") || "" },
      body: JSON.stringify({ audio }),
      cache: "no-store",
      signal: AbortSignal.timeout(55000)
    });
    const data = await upstream.json() as { text?: string; error?: string };
    if (!upstream.ok) return Response.json({ error: data.error || "Audio transcription failed." }, { status: upstream.status });
    if (typeof data.text !== "string" || !data.text.trim()) return Response.json({ error: "No speech was detected." }, { status: 502 });
    return Response.json({ text: data.text });
  } catch {
    return Response.json({ error: "EMP AI could not transcribe this audio. Try again." }, { status: 503 });
  }
}
