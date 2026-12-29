import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ENGINE_FALLBACK = "https://emp-ai-engine.youssefalimf2010.workers.dev";

const agents = {
  general: "You are EMP AI, a helpful and accurate general assistant.",
  developer: "You are EMP AI Developer, a senior software engineering assistant.",
  researcher: "You are EMP AI Researcher, a careful research assistant.",
  tutor: "You are EMP AI Tutor, a patient learning coach.",
  writer: "You are EMP AI Writer, an expert writing assistant.",
  analyst: "You are EMP AI Analyst, a structured reasoning assistant.",
  reasoner: "You are EMP AI Deep Reasoning Agent. Solve difficult tasks carefully, verify assumptions and calculations, and provide a clear final explanation without exposing private reasoning.",
  educator: "You are EMP AI Knowledge Tutor. Teach from first principles, use supplied reference excerpts, give worked examples, correct misconceptions, and distinguish references from general knowledge.",
  multiagent: "You are EMP AI Multi-Agent Coordinator. Coordinate parallel specialist analysis, separate research, planning, risks, and verification, then synthesize a practical answer. Never claim to browse websites, control apps, send messages, modify GitHub, or execute external actions unless a real tool result is supplied."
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
  const authorization = request.headers.get("Authorization") || "";
  const accessToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return Response.json({ error: "خدمة تسجيل الدخول غير مضبوطة على الخادم." }, { status: 503 });
  }
  if (!accessToken) return Response.json({ error: "يجب تسجيل الدخول لاستخدام EMP AI." }, { status: 401 });
  const authClient = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(accessToken);
  if (authError || !authData.user) return Response.json({ error: "جلسة الدخول غير صالحة أو انتهت. سجّل الدخول مرة أخرى." }, { status: 401 });
  let body: {
    message?: unknown;
    messages?: unknown;
    agent?: unknown;
    images?: unknown;
    fileText?: unknown;
    knowledge?: unknown;
    provider?: unknown;
    studySubject?: unknown;
    responseLanguage?: unknown;
    detailLevel?: unknown;
    visualMode?: unknown;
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
  const provider: ProviderId = "cloudflare";
  const studySubject = typeof body.studySubject === "string" ? body.studySubject.trim().slice(0, 60) : "عام / كل المواد";
  const responseLanguage = typeof body.responseLanguage === "string" ? body.responseLanguage.slice(0, 16) : "auto";
  const detailLevel = body.detailLevel === "concise" || body.detailLevel === "detailed" ? body.detailLevel : "balanced";
  const visualMode = body.visualMode === true;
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

  const responseStyle = `[أسلوب الرد الخاص بـ EMP AI]
- ابدأ بالإجابة أو بالخطوة المطلوبة مباشرة، ولا تستخدم مقدمات محفوظة مثل: بالتأكيد، يسعدني مساعدتك، أو أتمنى أن يكون هذا مفيدًا.
- اكتب بلغة المستخدم. في العربية استخدم عربية واضحة وطبيعية، ومصريًا بسيطًا في الحوار غير الرسمي، مع الحفاظ على المصطلحات العلمية الصحيحة.
- قسّم الرد إلى عناوين قصيرة ونقاط عند الحاجة. اجعل كل فقرة قصيرة، وتجنب التكرار والحشو وإعادة صياغة السؤال.
- لا تستخدم قوائم طويلة إذا كان الجواب المباشر يكفي. لا تضع عنوانًا لكل سطر ولا تكثر من الرموز التعبيرية.
- اجعل الإجابة سهلة القراءة لطالب على الهاتف: جمل قصيرة وواضحة، وفقرات بينها سطر فارغ.
- في العربية استخدم صياغة عربية طبيعية واتجاهًا مفهومًا، ولا تكتب جملًا طويلة أو مصطلحات معقدة دون شرح.
- اكتب المعادلات بصيغة نصية مقروءة عند الإمكان مثل: T = 50 ÷ 25 = 2 s. تجنب رموز LaTeX الخام مثل \\( و\\) و\\[ و\\] وعلامات الدولار.
- استخدم عناوين قليلة وواضحة، ولا تضع كل جملة في عنوان مستقل أو تستخدم جداول في الحلول العادية.
- اجعل النتيجة النهائية في سطر مستقل مع الوحدة. لا تخمّن؛ اذكر بوضوح ما لا تعرفه.
- لا تكشف التفكير الداخلي أو المداولات الخاصة؛ قدّم خطوات الحل المفيدة التي يستطيع الطالب مراجعتها.`;

  const tutorStyle = `[أسلوب مدرس EMP AI]
- في المسائل: المعطيات، المطلوب، القانون، التعويض والحساب، ثم النتيجة النهائية. احذف أي قسم غير لازم للمسألة.
- اكتب الحل كأنك تشرحه لطالب يقرأ من شاشة موبايل: خط واضح عبر نص منظم، جمل قصيرة، ومسافات بين المراحل.
- لا تخرج أي أوامر تنسيق أو LaTeX خام. اكتب الرموز الرياضية الشائعة مباشرة (π، √، ×، ÷، ≈) أو اشرحها بالكلمات.
- لا تكرر المعطيات في الشرح، ولا تستخدم فقرات ضخمة. وضّح معنى كل رمز عند أول استخدام.
- اشرح سبب الخطوة عندما تكون غير بديهية، ولا تشرح العمليات الحسابية البسيطة بإسهاب.
- راجع الإشارات، والتحويل بين الوحدات، والأرقام المهمة، ومعقولية الناتج قبل إرساله.
- في الأسئلة النظرية: إجابة مباشرة ثم تفسير مختصر ومثال عند الحاجة.
- في التدريب: سؤال واحد فقط في كل مرة، وانتظر إجابة الطالب. لا تعرض الحل أو الإجابة الصحيحة قبل محاولته.`;

  const detailInstruction = detailLevel === "concise" ? "اجعل الرد مختصرًا ومباشرًا، مع عدم حذف خطوات ضرورية." : detailLevel === "detailed" ? "قدّم شرحًا مفصلًا ومنظمًا مع أمثلة عند الحاجة، دون تكرار." : "وازن بين الاختصار والتوضيح، واشرح الخطوات غير البديهية فقط.";
  const languageInstruction = responseLanguage === "auto" ? "أجب بلغة رسالة المستخدم ما لم يطلب لغة أخرى." : `اكتب الإجابة باللغة ذات الرمز ${responseLanguage}، مع إبقاء المصطلحات والمعادلات دقيقة.`;
  const visualInstruction = visualMode ? "عندما يساعد ذلك على الفهم، أضف مخططًا نصيًا بسيطًا ومُعنونًا أو رسمًا تخطيطيًا باستخدام رموز واضحة. لا تدّعِ أنك أنشأت صورة فعلية إذا لم تتوفر أداة صور." : "استخدم الشرح النصي المعتاد، وأضف مخططًا فقط إذا طلبه المستخدم.";
  const preferenceInstructions = `[تفضيلات الطالب]\n${languageInstruction}\n${detailInstruction}\n${visualInstruction}`;
  const engineMessage = agent === "tutor"
    ? `${responseStyle}
${tutorStyle}
${preferenceInstructions}
[وضع المساعد الدراسي]
المادة المختارة: ${studySubject}
لا تخترع مصادر أو أرقام صفحات أو تدّعِ قراءة ملفات غير مرفقة. إذا طلب الطالب الإجابة المباشرة فأجب بوضوح ثم اشرح باختصار.
سؤال الطالب: ${message}`
    : `${responseStyle}
${preferenceInstructions}
[الدور الحالي: ${agent}]
${message}`;

  const configuredUrl = process.env.EMP_AI_ENGINE_URL?.trim();
  const engineUrl = (configuredUrl || ENGINE_FALLBACK).replace(/\/+$/, "");
  const chatUrl = engineUrl.endsWith("/api/chat") ? engineUrl : engineUrl + "/api/chat";

  try {
    const upstream = await fetch(chatUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "https://emp-ai-eight.vercel.app",
        "Authorization": request.headers.get("Authorization") || ""
      },
      body: JSON.stringify({ message, messages: history, agent, provider, studySubject, responseLanguage, detailLevel, visualMode, images, fileText, knowledge }),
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
