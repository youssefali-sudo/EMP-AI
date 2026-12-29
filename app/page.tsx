"use client";
import { useEffect, useRef, useState } from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "../lib/supabase";
import { Capacitor } from "@capacitor/core";

type ChatMessage = { role: "user" | "assistant"; content: string };
type LibraryItem = { id: string; name: string; path: string; mime_type: string; size: number; created_at: string };
type ProjectItem = { id: string; name: string; description: string; created_at: string };
type PendingAttachment = { name: string; images: string[]; fileText: string };
type AgentId = "general" | "developer" | "researcher" | "tutor" | "writer" | "analyst" | "reasoner" | "educator" | "multiagent";
type ProviderId = "cloudflare" | "mistral" | "ollama";
type ChatSession = { id: string; title: string; messages: ChatMessage[]; updatedAt: number; agent?: AgentId; provider?: ProviderId; pinned?: boolean; titleEdited?: boolean };
const agents: { id: AgentId; icon: string; en: string; ar: string; desc: string }[] = [
  { id: "general", icon: "✳", en: "General assistant", ar: "المساعد العام", desc: "Everyday questions and ideas" },
  { id: "developer", icon: "⌘", en: "Developer", ar: "مطور برمجيات", desc: "Code, debug, and build" },
  { id: "researcher", icon: "⌕", en: "Researcher", ar: "باحث", desc: "Analyze and compare information" },
  { id: "tutor", icon: "▤", en: "Study tutor", ar: "مدرس ومساعد دراسي", desc: "Learn step by step" },
  { id: "writer", icon: "✎", en: "Writer", ar: "كاتب ومحرر", desc: "Write and improve content" },
  { id: "analyst", icon: "◫", en: "Analyst", ar: "محلل", desc: "Reasoning and data analysis" },
  { id: "reasoner", icon: "✧", en: "Deep Reasoning Agent", ar: "وكيل التفكير العميق", desc: "Plan, solve, verify, and refine" },
  { id: "educator", icon: "🎓", en: "Knowledge Tutor", ar: "المعلم المعرفي", desc: "Teach from a searchable learning library" },
  { id: "multiagent", icon: "◎", en: "Multi-Agent", ar: "تنفيذ متعدد الوكلاء", desc: "Coordinate parallel specialist agents" }
];
import { ArrowLeft, ArrowUp, Sparkles, Paperclip, Image as ImageIcon, Mic, Plus, Menu, MessageSquare, Compass, Code2, FileText, ChevronDown, Globe2, Zap, ShieldCheck, Layers3, X, User, Bot, LogOut, LockKeyhole, Search, Copy, Download, RotateCcw, FolderPlus, FileVideo, Music, ExternalLink, Trash2, Volume2, Pin, Pencil, Upload, Github, Instagram, Youtube, GraduationCap, Settings2, Languages, Sun, Moon, Type, Eye, Network } from "lucide-react";

const translations: Record<string, Record<string,string>> = {"en":{"newChat":"New conversation","workspace":"WORKSPACE","chat":"Chat","explore":"Explore","projects":"Projects","library":"Library","soon":"SOON","tagline":"THINK BEYOND","status":"Systems ready","signIn":"Sign in","headline":"Make room for","possible":"what's possible.","intro":"One thoughtful space for your questions, ideas, files, and the work that moves you forward.","placeholder":"Ask EMP AI anything...","attach":"Attach","image":"Image","voice":"Voice","pace":"Your workspace, your pace","enter":"Enter to send · Shift + Enter for a new line","start":"A GOOD PLACE TO START","developed":"Developed by Youssef Ali","you":"You","thinking":"EMP AI is thinking…"},"ar":{"newChat":"محادثة جديدة","workspace":"مساحة العمل","chat":"المحادثة","explore":"استكشف","projects":"المشروعات","library":"المكتبة","soon":"قريبًا","tagline":"فكّر أبعد","status":"الأنظمة جاهزة","signIn":"تسجيل الدخول","headline":"افسح المجال","possible":"لكل ما هو ممكن.","intro":"مساحة واحدة لأسئلتك وأفكارك وملفاتك وأعمالك التي تدفعك للأمام.","placeholder":"اسأل EMP AI عن أي شيء...","attach":"إرفاق","image":"صورة","voice":"صوت","pace":"مساحة عملك، وتيرتك","enter":"Enter للإرسال · Shift + Enter لسطر جديد","start":"مكان جيد للبدء","developed":"تطوير يوسف علي","you":"أنت","thinking":"يفكر EMP AI الآن…"},"fr":{"newChat":"Nouvelle conversation","workspace":"ESPACE DE TRAVAIL","chat":"Discussion","explore":"Explorer","projects":"Projets","library":"Bibliothèque","soon":"BIENTÔT","tagline":"VOIR PLUS LOIN","status":"Systèmes prêts","signIn":"Se connecter","headline":"Faites place à","possible":"tous les possibles.","intro":"Un espace pour vos questions, idées, fichiers et projets.","placeholder":"Demandez n’importe quoi à EMP AI…","attach":"Joindre","image":"Image","voice":"Voix","pace":"Votre espace, votre rythme","enter":"Entrée pour envoyer · Maj + Entrée pour une ligne","start":"UN BON POINT DE DÉPART","developed":"Développé par Youssef Ali","you":"Vous","thinking":"EMP AI réfléchit…"},"es":{"newChat":"Nueva conversación","workspace":"ESPACIO DE TRABAJO","chat":"Chat","explore":"Explorar","projects":"Proyectos","library":"Biblioteca","soon":"PRONTO","tagline":"PIENSA MÁS ALLÁ","status":"Sistemas listos","signIn":"Iniciar sesión","headline":"Haz espacio para","possible":"lo que es posible.","intro":"Un espacio para tus preguntas, ideas, archivos y proyectos.","placeholder":"Pregunta lo que quieras a EMP AI…","attach":"Adjuntar","image":"Imagen","voice":"Voz","pace":"Tu espacio, a tu ritmo","enter":"Enter para enviar · Shift + Enter para nueva línea","start":"UN BUEN LUGAR PARA EMPEZAR","developed":"Desarrollado por Youssef Ali","you":"Tú","thinking":"EMP AI está pensando…"},"de":{"newChat":"Neues Gespräch","workspace":"ARBEITSBEREICH","chat":"Chat","explore":"Entdecken","projects":"Projekte","library":"Bibliothek","soon":"BALD","tagline":"WEITERDENKEN","status":"Systeme bereit","signIn":"Anmelden","headline":"Schaffe Raum für","possible":"neue Möglichkeiten.","intro":"Ein Ort für Fragen, Ideen, Dateien und Projekte.","placeholder":"Frage EMP AI etwas…","attach":"Anhang","image":"Bild","voice":"Sprache","pace":"Dein Arbeitsbereich, dein Tempo","enter":"Enter zum Senden · Shift + Enter für neue Zeile","start":"EIN GUTER START","developed":"Entwickelt von Youssef Ali","you":"Du","thinking":"EMP AI denkt nach…"},"pt":{"newChat":"Nova conversa","workspace":"ESPAÇO DE TRABALHO","chat":"Conversa","explore":"Explorar","projects":"Projetos","library":"Biblioteca","soon":"EM BREVE","tagline":"PENSE ALÉM","status":"Sistemas prontos","signIn":"Entrar","headline":"Abra espaço para","possible":"o que é possível.","intro":"Um espaço para perguntas, ideias, arquivos e projetos.","placeholder":"Pergunte qualquer coisa ao EMP AI…","attach":"Anexar","image":"Imagem","voice":"Voz","pace":"Seu espaço, seu ritmo","enter":"Enter para enviar · Shift + Enter para nova linha","start":"UM BOM COMEÇO","developed":"Desenvolvido por Youssef Ali","you":"Você","thinking":"EMP AI está pensando…"},"hi":{"newChat":"नई बातचीत","workspace":"कार्यस्थल","chat":"चैट","explore":"खोजें","projects":"प्रोजेक्ट","library":"लाइब्रेरी","soon":"जल्द","tagline":"आगे सोचें","status":"सिस्टम तैयार","signIn":"साइन इन","headline":"जगह बनाएं","possible":"नई संभावनाओं के लिए।","intro":"आपके सवालों, विचारों, फ़ाइलों और काम के लिए एक जगह।","placeholder":"EMP AI से कुछ भी पूछें…","attach":"संलग्न करें","image":"छवि","voice":"आवाज़","pace":"आपका कार्यस्थल, आपकी गति","enter":"भेजने के लिए Enter · नई पंक्ति के लिए Shift + Enter","start":"शुरू करने के लिए अच्छी जगह","developed":"Youssef Ali द्वारा विकसित","you":"आप","thinking":"EMP AI सोच रहा है…"},"zh":{"newChat":"新对话","workspace":"工作区","chat":"聊天","explore":"探索","projects":"项目","library":"资料库","soon":"即将推出","tagline":"突破思维","status":"系统就绪","signIn":"登录","headline":"为可能性","possible":"留出空间。","intro":"集中处理问题、想法、文件和工作。","placeholder":"向 EMP AI 提问…","attach":"附件","image":"图片","voice":"语音","pace":"你的工作区，你的节奏","enter":"Enter 发送 · Shift + Enter 换行","start":"从这里开始","developed":"由 Youssef Ali 开发","you":"你","thinking":"EMP AI 正在思考…"},"ja":{"newChat":"新しい会話","workspace":"ワークスペース","chat":"チャット","explore":"探索","projects":"プロジェクト","library":"ライブラリ","soon":"近日公開","tagline":"その先を考える","status":"システム準備完了","signIn":"ログイン","headline":"可能性のために","possible":"余白をつくろう。","intro":"質問、アイデア、ファイル、仕事のための場所。","placeholder":"EMP AI に何でも聞いてください…","attach":"添付","image":"画像","voice":"音声","pace":"あなたの空間、あなたのペース","enter":"Enter で送信 · Shift + Enter で改行","start":"ここから始めよう","developed":"Youssef Ali 制作","you":"あなた","thinking":"EMP AI が考えています…"},"tr":{"newChat":"Yeni sohbet","workspace":"ÇALIŞMA ALANI","chat":"Sohbet","explore":"Keşfet","projects":"Projeler","library":"Kütüphane","soon":"YAKINDA","tagline":"ÖTESİNİ DÜŞÜN","status":"Sistemler hazır","signIn":"Giriş yap","headline":"Yer aç","possible":"mümkün olan her şeye.","intro":"Sorularınız, fikirleriniz, dosyalarınız ve işleriniz için tek alan.","placeholder":"EMP AI'ye her şeyi sor…","attach":"Ekle","image":"Görsel","voice":"Ses","pace":"Çalışma alanın, senin hızın","enter":"Göndermek için Enter · Yeni satır için Shift + Enter","start":"BAŞLAMAK İÇİN İYİ BİR YER","developed":"Youssef Ali tarafından geliştirildi","you":"Sen","thinking":"EMP AI düşünüyor…"}};
const languageOptions=[{code:"auto",label:"🌐 Auto"},{code:"en",label:"English"},{code:"ar",label:"العربية"},{code:"fr",label:"Français"},{code:"es",label:"Español"},{code:"de",label:"Deutsch"},{code:"pt",label:"Português"},{code:"hi",label:"हिन्दी"},{code:"zh",label:"中文"},{code:"ja",label:"日本語"},{code:"tr",label:"Türkçe"}];
const responseLanguageOptions=[...languageOptions.filter(option=>option.code!=="auto"),{code:"ru",label:"Русский"},{code:"it",label:"Italiano"},{code:"ko",label:"한국어"},{code:"id",label:"Bahasa Indonesia"},{code:"ur",label:"اردو"},{code:"fa",label:"فارسی"},{code:"bn",label:"বাংলা"},{code:"nl",label:"Nederlands"},{code:"pl",label:"Polski"},{code:"uk",label:"Українська"},{code:"vi",label:"Tiếng Việt"},{code:"th",label:"ไทย"},{code:"sw",label:"Kiswahili"},{code:"he",label:"עברית"},{code:"el",label:"Ελληνικά"},{code:"sv",label:"Svenska"},{code:"ta",label:"தமிழ்"},{code:"ms",label:"Bahasa Melayu"},{code:"fil",label:"Filipino"}];

const suggestions = [
  { icon: <FileText size={18}/>, title: "Understand a document", desc: "Summarize, extract, and explain files" },
  { icon: <ImageIcon size={18}/>, title: "Explore an image", desc: "Analyze visuals and get insights" },
  { icon: <Code2 size={18}/>, title: "Build something", desc: "Plan, write, and debug code" },
  { icon: <Compass size={18}/>, title: "Research a topic", desc: "Explore ideas and compare options" },
];

export default function Home() {
  const supabase = getSupabaseBrowserClient();
  const [authUser,setAuthUser] = useState<SupabaseUser | null>(null);
  const [isNativeApp,setIsNativeApp] = useState(false);
  const [authChecked,setAuthChecked] = useState(false);
  const [authOpen,setAuthOpen] = useState(false);
  const [authMode,setAuthMode] = useState<"signin"|"signup">("signin");
  const [authEmail,setAuthEmail] = useState("");
  const [authPassword,setAuthPassword] = useState("");
  const [birthDate,setBirthDate] = useState("");
  const [ageRequired,setAgeRequired] = useState(false);
  const [ageBusy,setAgeBusy] = useState(false);
  const [ageMessage,setAgeMessage] = useState("");
  const [authBusy,setAuthBusy] = useState(false);
  const [authMessage,setAuthMessage] = useState("");
  const [cloudReady,setCloudReady] = useState(false);
  const [selectedAgent,setSelectedAgent] = useState<AgentId>("tutor");
  const [selectedProvider,setSelectedProvider] = useState<ProviderId>("cloudflare");
  const [studySubject,setStudySubject] = useState("عام / كل المواد");
  const [studySubjectLoaded,setStudySubjectLoaded] = useState(false);
  const [prompt,setPrompt] = useState("");
  const [language,setLanguage] = useState("auto");
  const [responseLanguage,setResponseLanguage] = useState("auto");
  const [detailLevel,setDetailLevel] = useState("balanced");
  const [visualMode,setVisualMode] = useState(true);
  const [theme,setTheme] = useState<"light"|"dark">("light");
  const [fontScale,setFontScale] = useState("normal");
  const [settingsOpen,setSettingsOpen] = useState(false);
  const activeLanguage = language === "auto" ? (typeof navigator !== "undefined" && navigator.language ? navigator.language.split("-")[0] : "en") : language;
  const locale = translations[activeLanguage] || translations.en;
  const rtl = ["ar","fa","ur","he"].includes(activeLanguage);
  const [messages,setMessages] = useState<ChatMessage[]>([]);
  const [conversations,setConversations] = useState<ChatSession[]>([]);
  const [activeChatId,setActiveChatId] = useState("default");
  const [historyLoaded,setHistoryLoaded] = useState(false);
  const [busy,setBusy] = useState(false);
  const [menu,setMenu] = useState(false);
  const [historyQuery,setHistoryQuery] = useState("");
  const [copiedIndex,setCopiedIndex] = useState<number | null>(null);
  const [error,setError] = useState("");
  const [started,setStarted] = useState(false);
  const [workspaceView,setWorkspaceView] = useState<"chat"|"library"|"projects">("chat");
  const [libraryItems,setLibraryItems] = useState<LibraryItem[]>([]);
  const [projectItems,setProjectItems] = useState<ProjectItem[]>([]);
  const [workspaceBusy,setWorkspaceBusy] = useState(false);
  const [workspaceNotice,setWorkspaceNotice] = useState("");
  const [pendingAttachment,setPendingAttachment] = useState<PendingAttachment | null>(null);
  const [mediaBusy,setMediaBusy] = useState(false);
  const [isRecording,setIsRecording] = useState(false);
  const [voiceReplies,setVoiceReplies] = useState(false);
  const [voiceConversation,setVoiceConversation] = useState(false);
  const [speechVoices,setSpeechVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI,setSelectedVoiceURI] = useState("");
  const [recognitionLocale,setRecognitionLocale] = useState("ar-EG");
  const speechRecognitionRef = useRef<any>(null);
  const voiceRestartRef = useRef(false);
  const voiceWaitingForReplyRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const [appUpdate, setAppUpdate] = useState<{ version: string; notes: string; url: string } | null>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [showBoot, setShowBoot] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => setSpeechVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;
    async function checkForAppUpdate() {
      setUpdateChecking(true);
      try {
        const [{ App }, response] = await Promise.all([
          import("@capacitor/app"),
          fetch("/app-version.json", { cache: "no-store" })
        ]);
        if (!response.ok) return;
        const [installedInfo, release] = await Promise.all([App.getInfo(), response.json()]);
        const installed = String(installedInfo.version || "0.0.0");
        const latest = String(release.version || installed);
        const installedBuild = Number.parseInt(String(installedInfo.build || "0"), 10) || 0;
        const latestBuild = Number.parseInt(String(release.buildNumber || "0"), 10) || 0;
        const compareVersions = (left: string, right: string) => {
          const a = left.split(".").map((part) => Number.parseInt(part, 10) || 0);
          const b = right.split(".").map((part) => Number.parseInt(part, 10) || 0);
          for (let index = 0; index < Math.max(a.length, b.length); index++) {
            const difference = (a[index] || 0) - (b[index] || 0);
            if (difference !== 0) return difference > 0 ? 1 : -1;
          }
          return 0;
        };
        const correctApp = !release.appId || release.appId === "com.empai.app";
        const isNewer = latestBuild > 0 && installedBuild > 0 ? latestBuild > installedBuild : compareVersions(latest, installed) > 0;
        if (active && correctApp && isNewer && /^https:\/\//.test(String(release.apkUrl || ""))) {
          setAppUpdate({ version: latest, notes: String(release.releaseNotes || "تحسينات وإصلاحات جديدة."), url: String(release.apkUrl) });
        } else if (active) {
          setAppUpdate(null);
        }
      } catch {
        // Update checks are best-effort and must never interrupt chat.
      } finally {
        if (active) setUpdateChecking(false);
      }
    }
    checkForAppUpdate();
    const interval = window.setInterval(checkForAppUpdate, 6 * 60 * 60 * 1000);
    window.addEventListener("focus", checkForAppUpdate);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", checkForAppUpdate);
    };
  }, []);

  useEffect(() => {
    const bootTimer = window.setTimeout(() => setShowBoot(false), 2800);
    return () => window.clearTimeout(bootTimer);
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedLanguage = localStorage.getItem("emp-ai-language");
    if (savedLanguage) setLanguage(savedLanguage);
    setPrompt(localStorage.getItem("emp-ai-draft") || "");
    try {
      const saved = localStorage.getItem("emp-ai-conversations");
      const parsed = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed) && parsed.length) {
        const restored = parsed
          .filter((chat) => chat && typeof chat.id === "string" && Array.isArray(chat.messages))
          .map((chat) => ({
            id: chat.id,
            title: typeof chat.title === "string" ? chat.title : "New conversation",
            updatedAt: typeof chat.updatedAt === "number" ? chat.updatedAt : Date.now(),
            agent: (chat.agent || "general") as AgentId,
            provider: "cloudflare" as ProviderId,
            pinned: !!chat.pinned,
            titleEdited: !!chat.titleEdited,
            messages: chat.messages.filter((item: unknown): item is ChatMessage => !!item && typeof item === "object" && (((item as ChatMessage).role === "user") || ((item as ChatMessage).role === "assistant")) && typeof (item as ChatMessage).content === "string")
          }))
          .sort((a, b) => b.updatedAt - a.updatedAt);
        if (restored.length) {
          // Keep every previous conversation in Recents, but always enter on a clean new-chat screen.
          const freshId = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "chat-" + Date.now();
          setConversations(restored);
          setActiveChatId(freshId);
          setMessages([]);
          setStarted(false);
          setHistoryLoaded(true);
          return;
        }
      }
      // Migrate the previous single-chat format without losing its messages.
      const legacy = localStorage.getItem("emp-ai-active-chat");
      const legacyMessages = legacy ? JSON.parse(legacy) : [];
      const restored = Array.isArray(legacyMessages)
        ? legacyMessages.filter((item) => item && (item.role === "user" || item.role === "assistant") && typeof item.content === "string")
        : [];
      const migrated: ChatSession[] = restored.length ? [{ id: "legacy-" + Date.now(), title: restored.find((m: ChatMessage) => m.role === "user")?.content.slice(0, 42) || "Previous conversation", messages: restored, updatedAt: Date.now() }] : [];
      const freshId = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "chat-" + Date.now();
      setConversations(migrated);
      setActiveChatId(freshId);
      setMessages([]);
      setStarted(false);
    } catch {
      const initial: ChatSession = { id: "chat-" + Date.now(), title: "New conversation", messages: [], updatedAt: Date.now() };
      setConversations([initial]);
      setActiveChatId(initial.id);
      setMessages([]);
      setStarted(false);
    }
    setHistoryLoaded(true);
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    setConversations((current) => {
      const existing = current.find((chat) => chat.id === activeChatId);
      const firstUserMessage = messages.find((message) => message.role === "user")?.content;
      const updated: ChatSession = {
        id: activeChatId,
        provider: "cloudflare",
        title: existing?.titleEdited ? existing.title : firstUserMessage ? firstUserMessage.slice(0, 42) + (firstUserMessage.length > 42 ? "…" : "") : "New conversation",
        messages,
        updatedAt: Date.now(),
        agent: selectedAgent,
        pinned: !!existing?.pinned,
        titleEdited: !!existing?.titleEdited
      };
      return [updated, ...current.filter((chat) => chat.id !== activeChatId)].slice(0, 50);
    });
  }, [messages, activeChatId, historyLoaded, selectedAgent, selectedProvider]);

  useEffect(() => {
    if (!historyLoaded) return;
    localStorage.setItem("emp-ai-draft", prompt);
  }, [prompt, historyLoaded]);

  useEffect(() => {
    const savedSubject = localStorage.getItem("emp-ai-study-subject");
    if (savedSubject) setStudySubject(savedSubject);
    setStudySubjectLoaded(true);
  }, []);

  useEffect(() => {
    if (!studySubjectLoaded) return;
    localStorage.setItem("emp-ai-study-subject", studySubject);
  }, [studySubject, studySubjectLoaded]);

  useEffect(() => {
    if (!historyLoaded) return;
    localStorage.setItem("emp-ai-conversations", JSON.stringify(conversations));
    localStorage.setItem("emp-ai-active-chat-id", activeChatId);
  }, [conversations, activeChatId, historyLoaded]);

  useEffect(() => { setIsNativeApp(Capacitor.isNativePlatform()); }, []);

  useEffect(() => {
    if (!authUser) { setAgeRequired(false); return; }
    const savedBirthDate = String(authUser.user_metadata?.birth_date || "");
    setBirthDate(savedBirthDate);
    const parsed = new Date(savedBirthDate + "T00:00:00Z");
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(savedBirthDate) && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0,10) === savedBirthDate && parsed.getTime() <= Date.now();
    setAgeRequired(!valid);
  }, [authUser?.id, authUser?.user_metadata?.birth_date]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !supabase) return;
    let listener: { remove: () => Promise<void> } | undefined;
    let cancelled = false;
    (async () => {
      const { App } = await import("@capacitor/app");
      if (cancelled) return;
      listener = await App.addListener("appUrlOpen", async ({ url }) => {
        if (!url.startsWith("com.empai.app://auth/callback")) return;
        try {
          const code = new URL(url).searchParams.get("code");
          if (!code) throw new Error("لم يصل رمز تسجيل الدخول من مزود الحساب.");
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          const { Browser } = await import("@capacitor/browser");
          await Browser.close().catch(() => undefined);
        } catch (error) {
          setAuthMessage(error instanceof Error ? error.message : "تعذر إكمال تسجيل الدخول.");
        }
      });
    })().catch(error => setAuthMessage(error instanceof Error ? error.message : "تعذر تهيئة تسجيل الدخول الآمن."));
    return () => { cancelled = true; void listener?.remove(); };
  }, [supabase]);

  useEffect(() => {
    if (!supabase) {
      setAuthMessage("إعدادات تسجيل الدخول غير مكتملة. أضف NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY في إعدادات النشر.");
      setAuthChecked(true);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthMessage("تعذر التحقق من جلسة الدخول: " + error.message);
      setAuthUser(data.session?.user ?? null);
      setAuthChecked(true);
    }).catch(() => { if (active) { setAuthUser(null); setAuthChecked(true); } });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
      if (session) { setAuthOpen(false); setAuthPassword(""); setAuthMessage(""); }
      setAuthChecked(true);
      setCloudReady(false);
      if (!session) { setMessages([]); setStarted(false); }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supabase || !authUser) { setCloudReady(false); return; }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from("conversations").select("id,title,agent_id,messages,updated_at").order("updated_at", { ascending: false }).limit(50);
      if (cancelled) return;
      if (error) { setAuthMessage("تعذر تحميل المحادثات من Supabase: " + error.message); setCloudReady(true); return; }
      const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
      let localChats: ChatSession[] = [];
      try {
        const raw = localStorage.getItem("emp-ai-conversations");
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          localChats = parsed.filter((chat) => chat && typeof chat.id === "string" && Array.isArray(chat.messages)).map((chat) => ({
            ...chat,
            id: isUuid(chat.id) ? chat.id : crypto.randomUUID(),
            title: typeof chat.title === "string" ? chat.title : "New conversation",
            agent: (chat.agent || "general") as AgentId,
            messages: chat.messages.filter((item: unknown): item is ChatMessage => !!item && typeof item === "object" && (((item as ChatMessage).role === "user") || ((item as ChatMessage).role === "assistant")) && typeof (item as ChatMessage).content === "string"),
            updatedAt: typeof chat.updatedAt === "number" ? chat.updatedAt : Date.now()
          }));
        }
      } catch { localChats = []; }

      const cloudChats: ChatSession[] = (data || []).map((row) => ({
        id: row.id, title: row.title, agent: (row.agent_id || "general") as AgentId,
        provider: localChats.find(chat => chat.id === row.id)?.provider || "cloudflare",
        pinned: !!localChats.find(chat => chat.id === row.id)?.pinned,
        titleEdited: !!localChats.find(chat => chat.id === row.id)?.titleEdited,
        messages: Array.isArray(row.messages) ? row.messages as ChatMessage[] : [],
        updatedAt: new Date(row.updated_at).getTime()
      }));
      const cloudIds = new Set(cloudChats.map((chat) => chat.id));
      const merged = [...cloudChats, ...localChats.filter((chat) => !cloudIds.has(chat.id))]
        .sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 50);

      setConversations(merged);
      if (merged.length) {
        const active = merged[0];
        setActiveChatId(active.id);
        setMessages(active.messages);
        setSelectedAgent(active.agent || "general");
        setSelectedProvider("cloudflare");
        setStarted(active.messages.length > 0);
      }
      setCloudReady(true);
    })();
    return () => { cancelled = true; };
  }, [authUser?.id]);

  useEffect(() => {
    if (!supabase || !authUser || !cloudReady || !conversations.length) return;
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const rows = conversations.filter((chat) => uuidPattern.test(chat.id)).map((chat) => ({
      id: chat.id, user_id: authUser.id, title: chat.title,
      agent_id: chat.agent || "general", messages: chat.messages,
      updated_at: new Date(chat.updatedAt).toISOString()
    }));
    if (!rows.length) return;
    supabase.from("conversations").upsert(rows, { onConflict: "id" })
      .then(({ error }) => { if (error) setAuthMessage("تعذر حفظ المحادثات على السحابة: " + error.message); });
  }, [conversations, activeChatId, authUser?.id, cloudReady]);

  useEffect(() => {
    if (!supabase || !authUser) { setLibraryItems([]); setProjectItems([]); return; }
    let cancelled = false;
    (async () => {
      const [files, projects] = await Promise.all([
        supabase.from("library_files").select("id,name,path,mime_type,size,created_at").order("created_at", { ascending: false }),
        supabase.from("projects").select("id,name,description,created_at").order("created_at", { ascending: false })
      ]);
      if (cancelled) return;
      if (!files.error) setLibraryItems((files.data || []) as LibraryItem[]);
      if (!projects.error) setProjectItems((projects.data || []) as ProjectItem[]);
    })();
    return () => { cancelled = true; };
  }, [authUser?.id]);

  async function uploadLibraryFiles(files: FileList | File[]) {
    if (!supabase || !authUser) { setWorkspaceNotice("سجّل الدخول أولًا لحفظ ملفاتك في المكتبة."); setAuthOpen(true); return; }
    const chosen = Array.from(files);
    if (!chosen.length) return;
    setWorkspaceBusy(true); setWorkspaceNotice("");
    try {
      for (const file of chosen) {
        if (file.size > 50 * 1024 * 1024) throw new Error(`حجم ${file.name} أكبر من 50 MB.`);
        const safeName = file.name.replace(/[^\\w.\-\u0600-\u06FF]/g, "_");
        const path = `${authUser.id}/${Date.now()}-${safeName}`;
        const uploaded = await supabase.storage.from("emp-ai-files").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
        if (uploaded.error) throw uploaded.error;
        const saved = await supabase.from("library_files").insert({ user_id: authUser.id, name: file.name, path, mime_type: file.type || "application/octet-stream", size: file.size }).select("id,name,path,mime_type,size,created_at").single();
        if (saved.error) throw saved.error;
        setLibraryItems(current => [saved.data as LibraryItem, ...current]);
      }
      setWorkspaceNotice("تم حفظ الملفات في مكتبتك.");
    } catch (e) { setWorkspaceNotice(e instanceof Error ? e.message : "تعذر رفع الملفات."); }
    finally { setWorkspaceBusy(false); }
  }

  async function createProject() {
    const name = window.prompt("اسم المشروع الجديد؟");
    if (!name?.trim()) return;
    if (!supabase || !authUser) { setWorkspaceNotice("سجّل الدخول أولًا لإنشاء مشروع محفوظ."); setAuthOpen(true); return; }
    setWorkspaceBusy(true); setWorkspaceNotice("");
    const result = await supabase.from("projects").insert({ user_id: authUser.id, name: name.trim(), description: "" }).select("id,name,description,created_at").single();
    if (result.error) setWorkspaceNotice(result.error.message);
    else setProjectItems(current => [result.data as ProjectItem, ...current]);
    setWorkspaceBusy(false);
  }

  async function editProject(project: ProjectItem) {
    if (!supabase || !authUser) return;
    const description = window.prompt("وصف المشروع؟", project.description || "");
    if (description === null) return;
    setWorkspaceBusy(true); setWorkspaceNotice("");
    const result = await supabase.from("projects").update({ description: description.trim() })
      .eq("id", project.id).eq("user_id", authUser.id)
      .select("id,name,description,created_at").single();
    if (result.error) setWorkspaceNotice(result.error.message);
    else setProjectItems(current => current.map(item => item.id === project.id ? result.data as ProjectItem : item));
    setWorkspaceBusy(false);
  }

  async function deleteProject(project: ProjectItem) {
    if (!supabase || !authUser) return;
    if (!window.confirm("هل تريد حذف المشروع «" + project.name + "»؟")) return;
    setWorkspaceBusy(true); setWorkspaceNotice("");
    const result = await supabase.from("projects").delete().eq("id", project.id).eq("user_id", authUser.id);
    if (result.error) setWorkspaceNotice(result.error.message);
    else setProjectItems(current => current.filter(item => item.id !== project.id));
    setWorkspaceBusy(false);
  }

  async function deleteLibraryItem(item: LibraryItem) {
    if (!supabase) return;
    const removed = await supabase.storage.from("emp-ai-files").remove([item.path]);
    if (removed.error) { setWorkspaceNotice(removed.error.message); return; }
    const row = await supabase.from("library_files").delete().eq("id", item.id);
    if (row.error) { setWorkspaceNotice(row.error.message); return; }
    setLibraryItems(current => current.filter(file => file.id !== item.id));
  }

  async function openLibraryItem(item: LibraryItem) {
    if (!supabase) return;
    const result = await supabase.storage.from("emp-ai-files").createSignedUrl(item.path, 60 * 5);
    if (result.error) { setWorkspaceNotice(result.error.message); return; }
    window.open(result.data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function signInWithProvider(provider: "google" | "github") {
    if (!supabase) { setAuthMessage("إعدادات تسجيل الدخول غير مكتملة في Supabase."); return; }
    setAuthBusy(true);
    setAuthMessage("");
    const native = Capacitor.isNativePlatform();
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: native ? "com.empai.app://auth/callback" : `${window.location.origin}/`,
          skipBrowserRedirect: native,
          ...(provider === "github" ? { scopes: "read:user user:email" } : {})
        }
      });
      if (error) throw error;
      if (native && data.url) {
        const { Browser } = await import("@capacitor/browser");
        await Browser.open({ url: data.url });
      }
    } catch (e) {
      setAuthMessage(e instanceof Error ? e.message : "تعذر بدء تسجيل الدخول.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function submitAuth() {
    if (!supabase) { setAuthMessage("أضف إعدادات Supabase في Vercel أولًا."); return; }
    if (authMode === "signup") {
      const parsed = new Date(birthDate + "T00:00:00Z");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10) !== birthDate || parsed.getTime() > Date.now()) {
        setAuthMessage("أدخل تاريخ ميلاد صحيحًا للمتابعة."); return;
      }
    }
    setAuthBusy(true); setAuthMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword, options: { data: { birth_date: birthDate }, emailRedirectTo: `${window.location.origin}/` } })
      : await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
    setAuthBusy(false);
    if (result.error) { setAuthMessage(result.error.message); return; }
    if (authMode === "signup" && !result.data.session) setAuthMessage("تم إنشاء الحساب. راجع بريدك لتأكيد التسجيل، ثم سجّل الدخول.");
    else { setAuthOpen(false); setAuthPassword(""); setAuthMessage(""); }
  }

  async function saveBirthDate() {
    if (!supabase || !authUser) return;
    const parsed = new Date(birthDate + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10) !== birthDate || parsed.getTime() > Date.now()) {
      setAgeMessage("أدخل تاريخ ميلاد صحيحًا."); return;
    }
    setAgeBusy(true); setAgeMessage("");
    const { data, error } = await supabase.auth.updateUser({ data: { birth_date: birthDate } });
    setAgeBusy(false);
    if (error) { setAgeMessage(error.message); return; }
    if (data.user) setAuthUser(data.user);
    setAgeRequired(false);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setAuthUser(null); setCloudReady(false); setAuthOpen(false);
  }

  async function openAppUpdate() {
    if (!appUpdate) return;
    try {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url: appUpdate.url });
    } catch {
      window.open(appUpdate.url, "_blank", "noopener,noreferrer");
    }
  }

  function changeLanguage(value: string) { setLanguage(value); localStorage.setItem("emp-ai-language", value); }

  useEffect(() => {
    const savedResponseLanguage = localStorage.getItem("emp-ai-response-language");
    const savedDetail = localStorage.getItem("emp-ai-detail-level");
    const savedVisual = localStorage.getItem("emp-ai-visual-mode");
    const savedTheme = localStorage.getItem("emp-ai-theme");
    const savedFont = localStorage.getItem("emp-ai-font-scale");
    if (savedResponseLanguage) setResponseLanguage(savedResponseLanguage);
    if (savedDetail === "concise" || savedDetail === "balanced" || savedDetail === "detailed") setDetailLevel(savedDetail);
    if (savedVisual !== null) setVisualMode(savedVisual === "true");
    if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
    if (savedFont === "small" || savedFont === "normal" || savedFont === "large") setFontScale(savedFont);
  }, []);
  useEffect(() => {
    localStorage.setItem("emp-ai-response-language", responseLanguage);
    localStorage.setItem("emp-ai-detail-level", detailLevel);
    localStorage.setItem("emp-ai-visual-mode", String(visualMode));
    localStorage.setItem("emp-ai-theme", theme);
    localStorage.setItem("emp-ai-font-scale", fontScale);
  }, [responseLanguage, detailLevel, visualMode, theme, fontScale]);

  function readFileData(file: File) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => reject(new Error("تعذر قراءة الملف."));
      reader.readAsDataURL(file);
    });
  }

  async function extractVideoFrames(file: File) {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true; video.preload = "metadata"; video.src = objectUrl;
    try {
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error("تعذر قراءة الفيديو."));
      });
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(video.videoWidth, 960);
      canvas.height = Math.round(video.videoHeight * (canvas.width / video.videoWidth));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("تعذر تجهيز إطارات الفيديو.");
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const times = duration > 2 ? [0.5, duration / 2, Math.max(0.5, duration - 0.5)] : [0];
      const frames: string[] = [];
      for (const time of times) {
        video.currentTime = Math.min(time, Math.max(0, duration - 0.1));
        await new Promise<void>((resolve) => { video.onseeked = () => resolve(); });
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        frames.push(canvas.toDataURL("image/jpeg", 0.72));
      }
      return frames;
    } finally { URL.revokeObjectURL(objectUrl); }
  }

  async function prepareImageForAI(file: File) {
    const original = await readFileData(file);
    // Keep the complete JSON request below Vercel's serverless request-body ceiling.
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(original) && original.length <= 3_200_000) return original;
    if (typeof createImageBitmap !== "function") throw new Error("الصورة كبيرة أو بصيغة غير مدعومة. جرّب JPG أو PNG أصغر.");
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("تعذر تجهيز الصورة للتحليل.");
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let quality = 0.82;
      let blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("تعذر ضغط الصورة.")), "image/jpeg", quality));
      while (blob.size > 2_300_000 && quality > 0.48) {
        quality -= 0.12;
        blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("تعذر ضغط الصورة.")), "image/jpeg", quality));
      }
      if (blob.size > 2_300_000) throw new Error("الصورة ما زالت كبيرة بعد الضغط. اختر صورة أصغر.");
      return await readFileData(new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }));
    } finally { bitmap.close(); }
  }

  async function handleChatFile(file?: File) {
    if (!file) return;
    setMediaBusy(true); setError("");
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("الحد الأقصى للمرفق في المحادثة 8 MB حاليًا.");
      if (file.type.startsWith("image/")) {
        const data = await prepareImageForAI(file);
        setPendingAttachment({ name: file.name, images: [data], fileText: "" });
      } else if (file.type.startsWith("video/")) {
        const frames = await extractVideoFrames(file);
        setPendingAttachment({ name: file.name, images: frames, fileText: "The user attached a video. Analyze the sampled frames in chronological order and explain that the analysis is based on sampled frames, not every moment of the video." });
      } else if (/^(text\/|application\/(json|xml))/.test(file.type) || /\.(txt|md|csv|json|html|xml)$/i.test(file.name)) {
        const text = await file.text();
        if (text.length > 18000) throw new Error("الملف النصي أكبر من الحد المسموح للتحليل.");
        setPendingAttachment({ name: file.name, images: [], fileText: text });
      } else {
        throw new Error("نوع الملف غير مدعوم للتحليل المباشر بعد. يمكنك حفظه في المكتبة.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تجهيز المرفق."); }
    finally { setMediaBusy(false); }
  }


  function startHandsFreeListening() {
    if (!voiceRestartRef.current || typeof window === "undefined") return;
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      setError("المحادثة الصوتية المستمرة غير مدعومة هنا. جرّب Chrome على Android أو استخدم زر التسجيل العادي.");
      setVoiceConversation(false);
      voiceRestartRef.current = false;
      return;
    }
    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = recognitionLocale === "auto" ? (activeLanguage === "ar" ? "ar-EG" : "en-US") : recognitionLocale;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results || []).map((result: any) => result?.[0]?.transcript || "").join(" ").trim();
        if (transcript && voiceRestartRef.current) {
          voiceWaitingForReplyRef.current = true;
          setVoiceConversation(true);
          recognition.stop();
          void send(transcript, false, undefined, true);
        }
      };
      recognition.onerror = (event: any) => {
        if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
          voiceRestartRef.current = false;
          setVoiceConversation(false);
          setError("اسمح للمتصفح باستخدام الميكروفون لتشغيل المحادثة الصوتية.");
        }
      };
      recognition.onend = () => {
        if (voiceRestartRef.current && !voiceWaitingForReplyRef.current && !busy) window.setTimeout(() => {
          if (voiceRestartRef.current) startHandsFreeListening();
        }, 450);
      };
      speechRecognitionRef.current = recognition;
      recognition.start();
      setError("");
    } catch {
      if (voiceRestartRef.current) window.setTimeout(() => startHandsFreeListening(), 900);
    }
  }

  function toggleVoiceConversation() {
    if (voiceConversation) {
      voiceRestartRef.current = false;
      voiceWaitingForReplyRef.current = false;
      setVoiceConversation(false);
      speechRecognitionRef.current?.stop?.();
      speechRecognitionRef.current = null;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setError("");
      return;
    }
    const SpeechRecognitionCtor = typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
    if (!SpeechRecognitionCtor) {
      setError("المحادثة الصوتية المستمرة تحتاج متصفحًا يدعم التعرف على الكلام مثل Chrome. يمكنك استخدام تسجيل الرسائل الصوتية الحالي.");
      return;
    }
    if (!supabase || !authUser) {
      setAuthOpen(true);
      setError("سجّل الدخول أولًا لاستخدام المحادثة الصوتية.");
      return;
    }
    voiceRestartRef.current = true;
    setVoiceConversation(true);
    setVoiceReplies(true);
    startHandsFreeListening();
  }

  async function toggleVoiceMessage() {
    if (isRecording) { recorderRef.current?.stop(); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("التسجيل الصوتي غير مدعوم على هذا المتصفح.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = ["audio/webm;codecs=opus","audio/webm","audio/mp4"].find(type => MediaRecorder.isTypeSupported(type));
      const recorder = mimeType ? new MediaRecorder(stream,{mimeType}) : new MediaRecorder(stream);
      recordingChunksRef.current = [];
      recorder.ondataavailable = event => { if (event.data.size) recordingChunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        setIsRecording(false);
        const blob = new Blob(recordingChunksRef.current,{type:recorder.mimeType || "audio/webm"});
        if (!blob.size) { setError("لم يتم التقاط صوت. حاول مرة أخرى."); return; }
        if (blob.size > 3 * 1024 * 1024) { setError("التسجيل طويل جدًا. حاول تسجيل رسالة أقصر."); return; }
        setMediaBusy(true); setError("");
        try {
          if (!supabase || !authUser) { setAuthOpen(true); throw new Error("سجّل الدخول أولًا لاستخدام EMP AI."); }
          const {data:{session}} = await supabase.auth.getSession();
          if (!session?.access_token) throw new Error("انتهت جلسة الدخول. سجّل الدخول مرة أخرى.");
          const ext = (recorder.mimeType || "").includes("mp4") ? "mp4" : "webm";
          const file = new File([blob],"voice-message."+ext,{type:blob.type});
          const audio = await readFileData(file);
          const response = await fetch("/api/transcribe",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({audio})});
          const data = await response.json();
          if (!response.ok || !data.text) throw new Error(data.error || "لم أستطع فهم التسجيل الصوتي.");
          await send(data.text);
        } catch (e) { setError(e instanceof Error ? e.message : "تعذر معالجة الرسالة الصوتية."); }
        finally { setMediaBusy(false); }
      };
      recorder.onerror = () => { stream.getTracks().forEach(track => track.stop()); setIsRecording(false); setError("حدث خطأ أثناء التسجيل."); };
      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "لم يُسمح باستخدام الميكروفون. راجع أذونات المتصفح."); }
  }

  async function handleAudioFile(file?: File) {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { setError("الحد الأقصى للتسجيل الصوتي 3 MB حاليًا."); return; }
    setMediaBusy(true); setError("");
    try {
      const audio = await readFileData(file);
      if (!supabase || !authUser) { setAuthOpen(true); throw new Error("سجّل الدخول أولًا لاستخدام EMP AI."); }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setAuthUser(null); setAuthOpen(true); throw new Error("انتهت جلسة الدخول. سجّل الدخول مرة أخرى."); }
      const res = await fetch("/api/transcribe", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token }, body: JSON.stringify({ audio }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر تحويل الصوت إلى نص.");
      setPrompt(current => current ? current + "\n" + data.text : data.text);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحويل التسجيل."); }
    finally { setMediaBusy(false); }
  }

  async function send(value=prompt, retry=false, historyOverride?: ChatMessage[], voiceSession=false) {
    const text = value.trim();
    if ((!text && !pendingAttachment) || busy) return;
    if (!supabase || !authUser) {
      setAuthOpen(true);
      setError("سجّل الدخول أولًا لاستخدام EMP AI.");
      return;
    }

    if (!authUser.user_metadata?.birth_date) { setAgeRequired(true); setError("أكمل تاريخ الميلاد أولًا للمتابعة."); return; }

    setBusy(true);
    setError("");
    try {
      // Resolve the session inside the guarded flow so auth failures are shown
      // to the user and never leave the composer silently unresponsive.
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (sessionError || !accessToken) {
        setAuthUser(null);
        setAuthOpen(true);
        throw new Error("انتهت جلسة الدخول أو تعذر التحقق منها. سجّل الدخول مرة أخرى.");
      }

      const attachment = retry ? null : pendingAttachment;
      const attachmentLabel = attachment ? "\\n[مرفق: " + attachment.name + "]" : "";
      const visibleText = (text || "حلّل المرفق المرسل.") + attachmentLabel;
      const nextMessages: ChatMessage[] = retry
        ? (historyOverride || messages)
        : [...messages, { role: "user", content: visibleText }];

      setMessages(nextMessages);
      if (!retry) {
        setPrompt("");
        setPendingAttachment(null);
      }
      setStarted(true);

      let knowledge = "";
      const lookup = await supabase.rpc("search_emp_knowledge", {
        search_query: text || "شرح المرفق",
        limit_count: 8
      });
      if (!lookup.error && Array.isArray(lookup.data)) {
        knowledge = lookup.data.map((item: { subject?: string; title?: string; content?: string; source?: string }) =>
          "[" + (item.subject || "عام") + "] " + (item.title || "") + "\\n" +
          (item.content || "") + (item.source ? "\\nالمصدر: " + item.source : "")
        ).join("\\n\\n").slice(0, 14000);
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + accessToken
        },
        body: JSON.stringify({
          message: text || "حلّل المرفق المرسل.",
          messages: nextMessages,
          agent: selectedAgent,
          provider: selectedProvider,
          studySubject,
          responseLanguage,
          voiceSession,
          detailLevel,
          visualMode,
          images: attachment?.images || [],
          fileText: attachment?.fileText || "",
          knowledge
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر إرسال الرسالة. حاول مرة أخرى.");
      setMessages(current => [...current, {
        role: "assistant",
        content: data.text || "No response received."
      }]);
      if (voiceReplies && typeof window !== "undefined" && "speechSynthesis" in window && data.text) {
        window.speechSynthesis.cancel();
        const spoken = new SpeechSynthesisUtterance(String(data.text).replace(/```[\s\S]*?```/g,"تم إرسال كود في المحادثة."));
        spoken.lang = /[\u0600-\u06FF]/.test(String(data.text)) ? "ar" : "en";
        const availableVoices = window.speechSynthesis.getVoices();
        const preferredVoice = availableVoices.find(item => item.voiceURI === selectedVoiceURI) || availableVoices.find(item => item.lang.toLowerCase().startsWith(spoken.lang));
        if (preferredVoice) spoken.voice = preferredVoice;
        spoken.onend = () => {
          voiceWaitingForReplyRef.current = false;
          if (voiceRestartRef.current) startHandsFreeListening();
        };
        window.speechSynthesis.speak(spoken);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر الاتصال بـ EMP AI. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  async function copyMessage(content: string, index: number) {
    try { await navigator.clipboard.writeText(content); setCopiedIndex(index); window.setTimeout(() => setCopiedIndex(null), 1800); }
    catch { setError("تعذر نسخ الرد. تحقق من إذن الحافظة في المتصفح."); }
  }

  function exportConversation() {
    const transcript = messages.map((item) => `${item.role === "user" ? "You" : "EMP AI"}\n${item.content}`).join("\n\n---\n\n");
    const blob = new Blob([transcript], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "EMP-AI-conversation.txt"; anchor.click(); URL.revokeObjectURL(url);
  }

  function renameChat(chat: ChatSession) {
    const title = window.prompt("اسم المحادثة الجديد؟", chat.title || "محادثة جديدة");
    if (!title?.trim()) return;
    setConversations(current => current.map(item => item.id === chat.id ? { ...item, title: title.trim().slice(0, 80), titleEdited: true, updatedAt: Date.now() } : item));
  }

  function togglePinChat(chat: ChatSession) {
    setConversations(current => current.map(item => item.id === chat.id ? { ...item, pinned: !item.pinned, updatedAt: Date.now() } : item));
  }

  function exportAllChats() {
    const backup = { format: "emp-ai-backup-v1", createdAt: new Date().toISOString(), chats: conversations };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "EMP-AI-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function importAllChats(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError("ملف النسخة الاحتياطية أكبر من 10 MB."); return; }
    try {
      const backup = JSON.parse(await file.text());
      if (backup?.format !== "emp-ai-backup-v1" || !Array.isArray(backup.chats)) throw new Error("صيغة النسخة الاحتياطية غير صحيحة.");
      const imported: ChatSession[] = backup.chats.slice(0, 200).filter((chat: unknown) => !!chat && typeof chat === "object" && Array.isArray((chat as ChatSession).messages)).map((chat: ChatSession) => ({
        id: typeof chat.id === "string" ? chat.id : "chat-" + Date.now() + Math.random().toString(16).slice(2),
        title: String(chat.title || "محادثة مستوردة").slice(0, 80),
        agent: agents.some(agent => agent.id === chat.agent) ? chat.agent : "general",
        pinned: !!chat.pinned,
        titleEdited: !!chat.titleEdited,
        updatedAt: Number(chat.updatedAt) || Date.now(),
        messages: chat.messages.slice(0, 500).filter(message => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string").map(message => ({ role: message.role, content: message.content.slice(0, 20000) }))
      }));
      const merged = new Map(conversations.map(chat => [chat.id, chat]));
      for (const chat of imported) {
        const current = merged.get(chat.id);
        if (!current || chat.updatedAt >= current.updatedAt) merged.set(chat.id, chat);
      }
      const next = [...merged.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 200);
      setConversations(next);
      setError("تم استيراد ودمج " + imported.length + " محادثة.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "تعذر استيراد النسخة الاحتياطية.");
    }
  }

  function speakMessage(content: string) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) { setError("القراءة الصوتية غير مدعومة في هذا المتصفح."); return; }
    if (window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); return; }
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = /[\u0600-\u06FF]/.test(content) ? "ar" : "en";
    const availableVoices = window.speechSynthesis.getVoices();
    const voice = availableVoices.find(item => item.voiceURI === selectedVoiceURI) || availableVoices.find(item => item.lang.toLowerCase().startsWith(utterance.lang));
    if (voice) utterance.voice = voice;
    utterance.onerror = () => setError("تعذرت القراءة الصوتية.");
    window.speechSynthesis.speak(utterance);
  }

  function regenerateAnswer(index: number) {
    if (busy || index !== messages.length - 1 || messages[index]?.role !== "assistant") return;
    const history = messages.slice(0, index);
    const lastUser = [...history].reverse().find(message => message.role === "user");
    if (!lastUser) return;
    send(lastUser.content.replace(/\n\[مرفق:.*\]$/, ""), true, history);
  }

  function newChat() {
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "chat-" + Date.now().toString();
    const fresh: ChatSession = { id, title: "مذاكرة جديدة", messages: [], updatedAt: Date.now(), agent: "tutor" };
    setConversations((current) => [fresh, ...current.filter((chat) => chat.messages.length > 0)].slice(0, 50));
    setActiveChatId(id);
    setPrompt(""); localStorage.removeItem("emp-ai-draft"); setMessages([]); setError(""); setStarted(false); setSelectedAgent("tutor"); setSelectedProvider("cloudflare"); setMenu(false);
  }

  function openChat(chat: ChatSession) {
    setActiveChatId(chat.id);
    setMessages(chat.messages);
    setPrompt(""); localStorage.removeItem("emp-ai-draft");
    setError("");
    setStarted(chat.messages.length > 0);
    setSelectedAgent(chat.agent || "general");
    setSelectedProvider(chat.provider || "cloudflare");
    setMenu(false);
  }

  function deleteChat(id: string) {
    const remaining = conversations.filter((chat) => chat.id !== id);
    if (id === activeChatId) {
      const next = remaining[0] || { id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "chat-" + Date.now(), title: "مذاكرة جديدة", messages: [], updatedAt: Date.now(), agent: "tutor" as AgentId };
      setConversations(remaining.length ? remaining : [next]);
      if (supabase && authUser) supabase.from("conversations").delete().eq("id", id);
      setActiveChatId(next.id);
      setMessages(next.messages);
      setStarted(next.messages.length > 0);
    } else {
      setConversations(remaining);
      if (supabase && authUser) supabase.from("conversations").delete().eq("id", id);
    }
  }

  const experienceClass = isNativeApp ? "native-experience" : "web-experience";
  if (!authChecked) return <main className={`auth-gate ${experienceClass}`} dir="auto"><div className="auth-gate-card"><div className="auth-mark"><Sparkles size={21}/></div><h1>EMP AI</h1><p>جارٍ التحقق من تسجيل الدخول…</p></div></main>;
  if (!authUser) return (
    <main className={`emp-landing ${experienceClass}`} dir="rtl" lang="ar">
      <header className="landing-nav">
        <a className="landing-brand" href="/" aria-label="EMP AI"><span className="landing-brand-mark">✳</span><span>EMP <b>AI</b></span></a>
        <nav><a href="#features">المميزات</a><a href="#how">كيف يعمل</a><a href="#about">عن EMP AI</a></nav>
        <button className="landing-login-link" onClick={()=>{setAuthMode("signin");setAuthMessage("");setAuthOpen(true);}}>تسجيل الدخول</button>
      </header>
      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-eyebrow"><span/> مساعدك الذكي للدراسة والعمل والإبداع</div>
          <h1>فكّر أبعد.<br/><em>وأنجز بذكاء.</em></h1>
          <p>مساحة واحدة تجمع قوة الذكاء الاصطناعي مع أدوات تساعدك تفهم، تبحث، تكتب، وتحوّل أفكارك إلى إنجازات.</p>
          <div className="landing-actions">
            <button className="landing-primary" onClick={()=>{setAuthMode("signup");setAuthMessage("");setAuthOpen(true);}}>ابدأ مجانًا <ArrowUp size={18}/></button>
            <a className="landing-secondary" href="#features">اكتشف المميزات <span>←</span></a>
          </div>
          <div className="landing-trust"><span><ShieldCheck size={16}/> مساحة شخصية لحسابك</span><span><Sparkles size={16}/> أدوات ذكية في مكان واحد</span></div>
        </div>
        <div className="landing-visual" aria-label="EMP AI intelligent assistant illustration">
          <div className="landing-orbit orbit-one"/><div className="landing-orbit orbit-two"/>
          <div className="landing-glow"/>
          <div className="landing-bot-card"><div className="landing-bot-antenna"/><div className="landing-bot-face"><i/><i/><b/></div><div className="landing-bot-label">EMP <strong>AI</strong></div><small>THINK BEYOND</small></div>
          <div className="landing-float landing-float-top"><Sparkles size={17}/> إجابات أذكى</div>
          <div className="landing-float landing-float-bottom"><Mic size={17}/> تفاعل بالصوت</div>
        </div>
        <div className="landing-scroll">اكتشف مساحة أذكى <span>↓</span></div>
      </section>
      <section className="landing-features" id="features">
        <div className="landing-section-heading"><span>إمكانيات EMP AI</span><h2>كل أدواتك الذكية، <em>في مكان واحد.</em></h2><p>ابدأ من سؤال بسيط، وواصل حتى تصل إلى نتيجة واضحة.</p></div>
        <div className="landing-feature-grid">
          <article><span className="feature-icon"><Sparkles/></span><h3>محادثة ذكية</h3><p>ناقش أفكارك واحصل على مساعدة واضحة في مختلف الموضوعات.</p></article>
          <article><span className="feature-icon"><GraduationCap/></span><h3>مساعد دراسي</h3><p>افهم المفاهيم، حل المسائل، وتعلّم خطوة بخطوة.</p></article>
          <article><span className="feature-icon"><Mic/></span><h3>تفاعل صوتي</h3><p>تحدث مع EMP AI واستمع إلى الردود بطريقة طبيعية.</p></article>
          <article><span className="feature-icon"><Paperclip/></span><h3>ملفاتك وصورك</h3><p>ارفع ملفاتك وصورك واطلب تلخيصها أو تحليلها.</p></article>
        </div>
      </section>
      <section className="landing-bottom" id="how"><div><span>ابدأ رحلتك</span><h2>فكرتك تستحق مساحة أذكى.</h2><p>أنشئ حسابك وابدأ استخدام EMP AI.</p></div><button className="landing-primary" onClick={()=>{setAuthMode("signup");setAuthMessage("");setAuthOpen(true);}}>إنشاء حساب <ArrowUp size={18}/></button></section>
      <footer className="landing-footer" id="about"><span>© {new Date().getFullYear()} EMP AI</span><span>Developed by Youssef Ali</span><span>THINK BEYOND</span></footer>
      {authOpen && <div className="landing-auth-backdrop" onClick={()=>setAuthOpen(false)}>
        <section className="auth-modal auth-gate-card landing-auth-card" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={e=>e.stopPropagation()}>
          <button className="landing-auth-close" aria-label="إغلاق" onClick={()=>setAuthOpen(false)}>×</button>
          <div className="auth-mark"><Sparkles size={21}/></div>
          <span className="auth-gate-kicker">EMP AI · THINK BEYOND</span>
          <h2 id="auth-title">{authMode === "signup" ? "أنشئ حساب EMP AI" : "مرحبًا بعودتك"}</h2>
          <p>{authMode === "signup" ? "أنشئ حسابك وابدأ رحلتك مع أدوات EMP AI." : "سجّل الدخول للمتابعة إلى مساحة عملك."}</p>
          <div className="landing-social-auth">
            <button disabled={authBusy} onClick={()=>signInWithProvider("google")}>Google</button>
            <button disabled={authBusy} onClick={()=>signInWithProvider("github")}><Github size={16}/> GitHub</button>

          </div>
          <div className="landing-auth-divider"><span>أو بالبريد الإلكتروني</span></div>
          <label>البريد الإلكتروني<input type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label>
          {authMode === "signup" && <label>تاريخ الميلاد<input type="date" value={birthDate} max={new Date().toISOString().slice(0,10)} onChange={e=>setBirthDate(e.target.value)} required/></label>}
          <label>كلمة المرور<input type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="6 أحرف على الأقل" autoComplete={authMode === "signup" ? "new-password" : "current-password"}/></label>
          {authMessage && <div className="auth-message">{authMessage}</div>}
          <button className="auth-submit" disabled={authBusy || !authEmail.trim() || authPassword.length < 6 || !supabase || (authMode === "signup" && !birthDate)} onClick={submitAuth}>{authBusy ? "جارٍ التحقق…" : authMode === "signup" ? "إنشاء حساب" : "تسجيل الدخول"}</button>
          <button className="auth-switch" onClick={()=>{setAuthMode(authMode === "signup" ? "signin" : "signup");setAuthMessage("");}}>{authMode === "signup" ? "لديك حساب بالفعل؟ سجّل الدخول" : "مستخدم جديد؟ أنشئ حسابًا"}</button>
          {!supabase && <small className="auth-config-note">خدمة تسجيل الدخول غير مضبوطة بعد. يلزم إعداد Supabase.</small>}
        </section>
      </div>}
    </main>
  );

  return <main className={`shell ${theme === "dark" ? "theme-dark" : ""} ${experienceClass} ${started && workspaceView === "chat" ? "chat-focus" : ""} font-${fontScale}`} lang={activeLanguage} dir={rtl ? "rtl" : "ltr"}>
    {showBoot && <div className="boot-screen" role="status" aria-live="polite"><div className="boot-grid"/><div className="boot-content"><div className="boot-emblem"><div className="boot-orbit orbit-a"/><div className="boot-orbit orbit-b"/><div className="boot-bot"><span className="bot-antenna"/><span className="bot-eye eye-left"/><span className="bot-eye eye-right"/><span className="bot-mouth"/></div></div><div className="boot-kicker">NEXT-GEN INTELLIGENCE</div><div className="boot-title">EMP <span>AI</span></div><div className="boot-message">جاري تجهيز موقع EMP AI</div><div className="boot-subtitle">نجهّز لك مساحة أذكى للإبداع والإنجاز</div><div className="boot-progress"><i/></div><div className="boot-status"><span/> INITIALIZING CORE SYSTEMS</div></div><div className="boot-corner boot-left">EMP / CORE 01</div><div className="boot-corner boot-right">INTELLIGENCE IN MOTION</div></div>}
    {appUpdate && <div style={{position:"fixed",zIndex:1000,top:12,left:"50%",transform:"translateX(-50%)",width:"min(92vw,620px)",background:"#071b49",color:"#fff",border:"1px solid #4d75c8",borderRadius:16,padding:"14px 16px",boxShadow:"0 12px 40px #071b4960",display:"flex",gap:12,alignItems:"center",justifyContent:"space-between"}}>
      <div style={{minWidth:0}}><b>تحديث جديد من EMP AI · v{appUpdate.version}</b><div style={{fontSize:13,opacity:.85,marginTop:4}}>{appUpdate.notes}</div></div>
      <button onClick={openAppUpdate} style={{background:"#fff",color:"#071b49",fontWeight:700,border:0,padding:"9px 13px",borderRadius:10,whiteSpace:"nowrap",cursor:"pointer"}}>تحميل التحديث</button>
      <button onClick={()=>setAppUpdate(null)} aria-label="إغلاق إشعار التحديث" style={{background:"transparent",border:0,color:"#fff",fontSize:20,cursor:"pointer"}}>×</button>
    </div>}

    <div className="web-global-nav"><button className="web-mobile-menu" onClick={()=>setMenu(true)} aria-label="Open menu"><Menu size={19}/></button><div className="web-nav-brand"><span className="web-brand-symbol">✳</span><b>EMP <i>AI</i></b></div><nav className="web-nav-links" aria-label="Main navigation"><button onClick={()=>{setWorkspaceView("chat");newChat();}}>Overview</button><button onClick={()=>setWorkspaceView("projects")}>Projects</button><button onClick={()=>setWorkspaceView("library")}>Library</button><button className="active" onClick={()=>setWorkspaceView("chat")}>AI Assistant</button></nav><div className="web-nav-actions"><button onClick={()=>setSettingsOpen(true)} aria-label="Settings"><Settings2 size={19}/><span>Settings</span></button><button onClick={signOut} aria-label="Account"><User size={19}/></button></div></div>
    <aside className={menu?"sidebar open":"sidebar"}>
      <div className="brand"><div className="brand-mark"><span>✳</span><i className="brand-mark-orbit"/></div><div className="brand-copy"><b>EMP <i>AI</i></b><small>{locale.tagline}</small></div><button className="mobile-close" onClick={()=>setMenu(false)}><X size={18}/></button></div>
      <button className="new-chat" onClick={newChat}><Plus size={17}/> {locale.newChat} <span>⌘ K</span></button>
      <div className="side-label">{locale.workspace}</div>
      <nav><button className={workspaceView==="chat"?"nav-active":""} onClick={()=>{setWorkspaceView("chat");setMenu(false)}}><MessageSquare size={17}/> {locale.chat} {workspaceView==="chat"&&<span className="nav-dot"/>}</button><button onClick={()=>{setMenu(false);setError("Explore is coming soon.")}}><Compass size={17}/> {locale.explore}</button><button className={workspaceView==="projects"?"nav-active":""} onClick={()=>{setWorkspaceView("projects");setMenu(false);setWorkspaceNotice("")}}><Layers3 size={17}/> {locale.projects}</button><button className={workspaceView==="library"?"nav-active":""} onClick={()=>{setWorkspaceView("library");setMenu(false);setWorkspaceNotice("")}}><FileText size={17}/> {locale.library}</button></nav>
      <div className="history-heading">RECENT CHATS</div>
      <div className="history-search"><Search size={13}/><input value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)} placeholder="Search conversations"/></div>
      <div className="history-list">{[...conversations].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.updatedAt-a.updatedAt).filter(chat=>chat.messages.length>0 && (chat.title+" "+chat.messages.map(message=>message.content).join(" ")).toLowerCase().includes(historyQuery.toLowerCase())).map(chat=><div className={chat.id===activeChatId?"history-item selected":"history-item"} key={chat.id}><button className="history-open" onClick={()=>openChat(chat)} title={chat.title}><MessageSquare size={14}/><span>{chat.pinned?"★ ":""}{chat.title}</span></button><div className="history-tools"><button onClick={()=>togglePinChat(chat)} aria-label={chat.pinned?"Unpin conversation":"Pin conversation"} title={chat.pinned?"Unpin":"Pin"}><Pin size={12}/></button><button onClick={()=>renameChat(chat)} aria-label="Rename conversation" title="Rename"><Pencil size={12}/></button><button className="history-delete" onClick={()=>deleteChat(chat.id)} aria-label="Delete conversation" title="Delete conversation"><X size={13}/></button></div></div>)}</div>
      <div className="side-bottom"><a className="learn-link" href="/study"><span className="learn-icon"><GraduationCap size={19}/></span><span className="learn-copy"><b>Study Space</b><small>EMP Learn · AI Tutor</small></span><ExternalLink size={13}/></a><a className="learn-link" href="https://emp-learn.vercel.app/" target="_blank" rel="noreferrer"><span className="learn-icon"><GraduationCap size={19}/></span><span className="learn-copy"><b>EMP Learn</b><small>Learning platform</small></span><ExternalLink size={13}/></a><div className="social-block"><span className="social-caption">CONNECT WITH EMP</span><div className="social-links"><a href="https://www.instagram.com/emp.learn/" target="_blank" rel="noreferrer" aria-label="EMP Learn Instagram"><Instagram size={16}/></a><a href="https://www.youtube.com/@EMPLearn" target="_blank" rel="noreferrer" aria-label="EMP Learn YouTube"><Youtube size={16}/></a><a href="https://github.com/youssefali-sudo" target="_blank" rel="noreferrer" aria-label="EMP AI GitHub"><Github size={16}/></a></div></div><div className="profile profile-featured"><div className="avatar profile-avatar">{authUser?.email?.slice(0,1).toUpperCase() || "Y"}</div><div className="profile-details"><b>{authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || "Youssef Ali"}</b><small><Github size={11}/> <a href="https://github.com/youssefali-sudo" target="_blank" rel="noreferrer">@youssefali-sudo</a></small><em>{authUser?.email || "EMP AI · Founder"}</em></div><a className="profile-github" href="https://github.com/youssefali-sudo" target="_blank" rel="noreferrer" aria-label="Open GitHub profile"><ExternalLink size={14}/></a></div></div>
    </aside>
    {menu&&<button className="scrim" onClick={()=>setMenu(false)} aria-label="Close menu"/>}
    {isNativeApp && <nav className="native-bottom-nav" aria-label="تنقل التطبيق"><button className={workspaceView==="chat"?"active":""} onClick={()=>{setWorkspaceView("chat");setMenu(false);}}><MessageSquare size={19}/><span>المحادثة</span></button><button className={workspaceView==="projects"?"active":""} onClick={()=>{setWorkspaceView("projects");setMenu(false);}}><Layers3 size={19}/><span>المشروعات</span></button><button className={workspaceView==="library"?"active":""} onClick={()=>{setWorkspaceView("library");setMenu(false);}}><FileText size={19}/><span>المكتبة</span></button><button onClick={()=>setSettingsOpen(true)}><Settings2 size={19}/><span>الإعدادات</span></button></nav>}
    <section className="main-area">
      
      <header className="topbar"><button className="menu-toggle" onClick={()=>setMenu(true)}><Menu size={20}/></button><div className="crumb">Workspace <span>/</span> <b>{started?locale.chat:locale.newChat}</b></div><div className="top-actions"><span className="status"><span/> {locale.status}</span><button className="icon-button settings-trigger" onClick={()=>setSettingsOpen(true)} aria-label="Open settings" title="Settings"><Settings2 size={16}/></button><label className="language-picker" aria-label="Language"><Globe2 size={16}/><select value={language} onChange={e=>changeLanguage(e.target.value)}>{languageOptions.map(option=><option key={option.code} value={option.code}>{option.label}</option>)}</select></label>{authUser ? <button className="sign-in" onClick={signOut}><LogOut size={14}/> {authUser.email?.split("@")[0] || "Account"}</button> : <button className="sign-in" onClick={()=>{setAuthOpen(true);setAuthMessage("");}}><LockKeyhole size={14}/> {locale.signIn}</button>}</div></header>
      <div className={started?"content chat-content":"content"}>
        {!started&&<><div className="hero-orb orb-one"/><div className="hero-orb orb-two"/><div className="hero-orb orb-three"/></>}
        {workspaceView === "chat" && <div className={started?"hero chat-hero":"hero"}>
          {!started&&<div className="hero-intro emp-welcome">
            <div className="welcome-copy">
              <div className="eyebrow"><span className="eyebrow-spark"><Sparkles size={13}/></span> EMP CORE <span className="eyebrow-line"/></div>
              <div className="welcome-kicker">{activeLanguage==="ar"?"مساعدك الدراسي الذكي":"YOUR AI STUDY ASSISTANT"}</div>
              <h1>{activeLanguage==="ar"?"مرحبًا بك في":"Welcome to"}<br/><span>EMP AI</span></h1>
              <p className="hero-copy">{activeLanguage==="ar"?"مدرسك الذكي للشرح خطوة بخطوة، حل المسائل، تلخيص الدروس، والاستعداد للامتحانات. اختر المادة وابدأ سؤالك.":"Your AI study partner for step-by-step explanations, problem solving, lesson summaries, and exam preparation."}</p>
              <div className="welcome-trust"><span><i/> {activeLanguage==="ar"?"مدرسك متاح للمساعدة":"Your study tutor is ready"}</span><span>✳ {activeLanguage==="ar"?"شرح · حل · مراجعة":"LEARN · SOLVE · REVIEW"}</span></div>
            </div>
            <div className="hero-visual" aria-hidden="true">
              <div className="visual-halo halo-a"/><div className="visual-halo halo-b"/>
              <svg viewBox="0 0 520 360" role="presentation" focusable="false">
                <defs>
                  <linearGradient id="empOrb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7dd3fc"/><stop offset=".48" stopColor="#6478ff"/><stop offset="1" stopColor="#bd8aff"/></linearGradient>
                  <linearGradient id="empGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1d3b78"/><stop offset="1" stopColor="#111a3d"/></linearGradient>
                  <linearGradient id="empLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#54d9ef"/><stop offset="1" stopColor="#9d83ff"/></linearGradient>
                  <filter id="empGlow"><feGaussianBlur stdDeviation="12"/></filter>
                </defs>
                <ellipse cx="260" cy="310" rx="150" ry="22" fill="#4169e1" opacity=".18" filter="url(#empGlow)"/>
                <ellipse cx="260" cy="300" rx="150" ry="25" fill="none" stroke="#5575c8" strokeOpacity=".38" strokeWidth="1.5"/>
                <ellipse cx="260" cy="300" rx="105" ry="15" fill="none" stroke="#55d5e7" strokeOpacity=".45"/>
                <path d="M105 180 C120 48 400 35 420 180" fill="none" stroke="url(#empLine)" strokeOpacity=".45" strokeWidth="2" strokeDasharray="5 9"/>
                <circle cx="108" cy="178" r="5" fill="#68dff0"/><circle cx="418" cy="178" r="5" fill="#a58aff"/>
                <circle cx="260" cy="156" r="100" fill="#527bff" opacity=".12" filter="url(#empGlow)"/>
                <rect x="155" y="87" width="210" height="170" rx="48" fill="url(#empGlass)" stroke="#6e9cff" strokeOpacity=".72" strokeWidth="2"/>
                <rect x="168" y="100" width="184" height="144" rx="38" fill="none" stroke="#b9d4ff" strokeOpacity=".16"/>
                <path d="M260 58 V83" stroke="#75dff0" strokeWidth="4" strokeLinecap="round"/>
                <circle cx="260" cy="49" r="10" fill="#71e3ed" stroke="#d9fbff" strokeWidth="3"/>
                <circle cx="215" cy="157" r="13" fill="#7de6f1"/><circle cx="305" cy="157" r="13" fill="#a995ff"/>
                <circle cx="215" cy="157" r="4" fill="#17234b"/><circle cx="305" cy="157" r="4" fill="#17234b"/>
                <path d="M224 198 Q260 224 296 198" fill="none" stroke="#8ce7f2" strokeWidth="5" strokeLinecap="round"/>
                <rect x="205" y="264" width="110" height="12" rx="6" fill="#567bd6" opacity=".8"/>
                <path d="M192 276 L165 296 M328 276 L355 296" stroke="#6b8de0" strokeWidth="8" strokeLinecap="round"/>
                <circle cx="126" cy="91" r="17" fill="#162a58" stroke="#62d8ed"/><path d="M119 91h14m-7-7v14" stroke="#8eeaf4" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="394" cy="85" r="19" fill="#24204f" stroke="#a88aff"/><path d="M394 74l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#c6b5ff"/>
                <rect x="67" y="220" width="85" height="36" rx="12" fill="#12234c" stroke="#436bbd"/><circle cx="83" cy="238" r="4" fill="#63e0ed"/><path d="M95 238h43" stroke="#8faeea" strokeWidth="3" strokeLinecap="round"/>
                <rect x="370" y="220" width="85" height="36" rx="12" fill="#1b1d4b" stroke="#7865c5"/><path d="M385 238h50" stroke="#a99aff" strokeWidth="3" strokeLinecap="round"/>
                <path d="M80 130l5-12 5 12 12 5-12 5-5 12-5-12-12-5z" fill="#77e0ee" opacity=".8"/>
                <path d="M425 145l4-9 4 9 9 4-9 4-4 9-4-9-9-4z" fill="#b59bff" opacity=".8"/>
              </svg>
              <div className="visual-caption"><span className="visual-pulse"/> EMP AI <small>THINK BEYOND</small></div>
            </div>
          </div>}
          {started&&<div className="conversation" aria-live="polite">
            <div className="conversation-toolbar"><button type="button" className="chat-back-mobile" onClick={()=>setMenu(true)} aria-label="الرجوع إلى قائمة المحادثات" title="الرجوع إلى قائمة المحادثات"><ArrowLeft size={17}/><span>رجوع</span></button><span>{messages.length} messages</span><div className="toolbar-actions"><button onClick={exportConversation} disabled={!messages.length}><Download size={14}/> Export chat</button><button onClick={exportAllChats} disabled={!conversations.length}><Download size={14}/> Backup all</button><label className="import-backup"><Upload size={14}/> Import<input type="file" accept=".json,application/json" hidden onChange={e=>{importAllChats(e.target.files?.[0]);e.currentTarget.value="";}}/></label></div></div>
            {messages.map((message,index) => message.role === "user" ? <div className="user-message" key={`user-${index}`}><span className="message-avatar"><User size={16}/></span><div><b>{locale.you}</b><p>{message.content}</p></div></div> : <div className="assistant-message" key={`assistant-${index}`}><span className="answer-logo"><Sparkles size={15}/></span><div className="assistant-body"><b>{selectedAgent === "tutor" ? "EMP Study Tutor" : "EMP AI"}</b><div className="answer-text">{message.content}</div><div className="message-actions"><button onClick={()=>copyMessage(message.content,index)}><Copy size={13}/> {copiedIndex===index?"Copied":"Copy"}</button><button onClick={()=>speakMessage(message.content)}><Volume2 size={13}/> Listen</button>{index===messages.length-1&&<button onClick={()=>regenerateAnswer(index)} disabled={busy}><RotateCcw size={13}/> Regenerate</button>}</div></div></div>)}
            {busy&&<div className="assistant-message"><span className="answer-logo"><Sparkles size={15}/></span><div className="assistant-body"><b>{selectedAgent === "tutor" ? "EMP Study Tutor" : "EMP AI"}</b><div className="loading-note"><span className="spinner"/> {selectedAgent === "tutor" && activeLanguage==="ar" ? "يجهّز شرحك الدراسي..." : locale.thinking}</div></div></div>}
            {error&&<div className="assistant-message"><span className="answer-logo"><Sparkles size={15}/></span><div className="assistant-body"><b>EMP AI</b><div className="error-note">{error}<button className="retry-button" onClick={()=>send(messages.filter(m=>m.role==="user").at(-1)?.content || "",true)} disabled={busy}><RotateCcw size={12}/> Retry</button></div></div></div>}
          </div>}
          <div className="composer-wrap">
            <div className="agent-bar"><span><Bot size={15}/> {activeLanguage==="ar"?"المساعد الدراسي":"AI STUDY MODE"}</span><select value={selectedAgent} onChange={e=>setSelectedAgent(e.target.value as AgentId)}>{agents.map(agent=><option key={agent.id} value={agent.id}>{agent.icon} {activeLanguage==="ar"?agent.ar:agent.en}</option>)}</select><span className="engine-unified"><span className="engine-pulse"/> EMP CORE <small>{activeLanguage==="ar"?"محرك موحّد":"UNIFIED ENGINE"}</small></span>{selectedAgent === "tutor" && <label className="study-subject-picker"><GraduationCap size={14}/><select value={studySubject} onChange={e=>setStudySubject(e.target.value)} aria-label="المادة الدراسية"><option>عام / كل المواد</option><option>الفيزياء</option><option>الكيمياء</option><option>الرياضيات</option><option>الأحياء</option><option>اللغة العربية</option><option>اللغة الإنجليزية</option><option>التاريخ</option><option>الجغرافيا</option></select></label>}<small>{selectedAgent === "tutor" ? (activeLanguage==="ar" ? "شرح مبسط مع أمثلة وتدريب" : "Step-by-step teaching and practice") : agents.find(a=>a.id===selectedAgent)?.desc}</small></div>
            {selectedAgent === "tutor" && <div className="study-quick-actions"><button onClick={()=>send("اشرح لي الفكرة ببساطة مع مثال.")}>شرح مبسط</button><button onClick={()=>send("حل المسألة خطوة بخطوة مع الوحدات.")}>حل خطوة بخطوة</button><button onClick={()=>send("اختبر فهمي بسؤال واحد وانتظر إجابتي.")}>اختبرني</button><button onClick={()=>send("لخّص أهم النقاط والقوانين.")}>ملخص سريع</button><button onClick={()=>setPrompt(current=>current ? current+"\nاشرح باستخدام رسم تخطيطي مبسط ومُعنون." : "اشرح هذا الموضوع باستخدام رسم تخطيطي مبسط ومُعنون.")}><Network size={13}/> شرح بصري</button></div>}
            <div className="composer"><input ref={fileInputRef} type="file" hidden accept="image/*,video/*,.txt,.md,.csv,.json,.html,.xml" onChange={e=>{handleChatFile(e.target.files?.[0]);e.currentTarget.value="";}}/><input ref={audioInputRef} type="file" hidden accept="audio/*" onChange={e=>{handleAudioFile(e.target.files?.[0]);e.currentTarget.value="";}}/>{pendingAttachment&&<div className="pending-attachment"><span>{pendingAttachment.name}</span><button onClick={()=>setPendingAttachment(null)} aria-label="Remove attachment"><X size={14}/></button></div>}{mediaBusy&&<div className="pending-attachment">جارٍ تجهيز المرفق…</div>}<textarea value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}}} placeholder={selectedAgent==="tutor" && activeLanguage==="ar" ? "اسأل عن درس أو مسألة أو اطلب اختبارًا قصيرًا..." : locale.placeholder} rows={2}/><div className="composer-tools"><div className="tool-group"><button title="Attach image, video, or text file" onClick={()=>fileInputRef.current?.click()}><Paperclip size={17}/><span>{locale.attach}</span></button><button title="Choose an image" onClick={()=>fileInputRef.current?.click()}><ImageIcon size={17}/><span>{locale.image}</span></button><button title="Record a voice message; EMP AI will reply aloud" onClick={toggleVoiceMessage} disabled={mediaBusy||busy} className={isRecording?"voice-recording":""}><Mic size={17}/><span>{isRecording?"إيقاف التسجيل":mediaBusy?"جاري الاستماع...":"رسالة صوتية"}</span></button><button title={voiceConversation?"إنهاء المحادثة الصوتية":"بدء محادثة صوتية مستمرة"} onClick={toggleVoiceConversation} disabled={busy||mediaBusy} className={voiceConversation?"voice-recording":""}><Mic size={17}/><span>{voiceConversation?"إنهاء المحادثة":"محادثة صوتية"}</span></button><button title={voiceReplies?"إيقاف الرد الصوتي":"تشغيل الرد الصوتي"} onClick={()=>{setVoiceReplies(v=>!v);if(voiceReplies&&"speechSynthesis" in window)window.speechSynthesis.cancel();}}><Volume2 size={17}/><span>{voiceReplies?"الصوت يعمل":"رد صوتي"}</span></button><button title="Upload an audio file" onClick={()=>audioInputRef.current?.click()}><Mic size={17}/><span>رفع صوت</span></button></div><button type="button" className="send" onClick={()=>send()} disabled={(!prompt.trim()&&!pendingAttachment)||busy||mediaBusy} aria-label="Send message" title="إرسال الرسالة">{busy?<span className="spinner"/>:<ArrowUp size={19}/>}</button></div></div>
            <div className="composer-foot"><span><ShieldCheck size={13}/> {locale.pace}</span><span>{locale.enter}</span></div>
          </div>
          {!started&&<><div className="suggestion-heading">{locale.start} <span/></div><div className="suggestions">{(activeLanguage==="ar"?[{icon:<GraduationCap size={18}/>,title:"اشرح لي الدرس",desc:"شرح مبسط خطوة بخطوة مع أمثلة"},{icon:<Code2 size={18}/>,title:"حل مسألة",desc:"المعطيات والقانون وخطوات الحل"},{icon:<FileText size={18}/>,title:"لخّص الدرس",desc:"أهم الأفكار والتعريفات والقوانين"},{icon:<Sparkles size={18}/>,title:"اختبر فهمي",desc:"أسئلة تدريبية بدون كشف الإجابة"}]:[{icon:<GraduationCap size={18}/>,title:"Explain a lesson",desc:"Step-by-step teaching with examples"},{icon:<Code2 size={18}/>,title:"Solve a problem",desc:"Givens, formula, and solution steps"},{icon:<FileText size={18}/>,title:"Summarize a lesson",desc:"Key ideas, definitions, and formulas"},{icon:<Sparkles size={18}/>,title:"Test my understanding",desc:"Practice questions with feedback"}]).map((s,i)=><button className="suggestion" key={s.title} onClick={()=>send((activeLanguage==="ar"?["اشرح لي الدرس خطوة بخطوة مع مثال بسيط.","حل المسألة مع توضيح المعطيات والقانون والتعويض والوحدات.","لخّص الدرس في نقاط واستخرج التعريفات والقوانين المهمة.","اختبر فهمي بخمسة أسئلة متدرجة، سؤالًا واحدًا في كل مرة."]:["Explain this lesson step by step with a simple example.","Solve this problem and show givens, formula, substitution, and units.","Summarize the lesson and extract key definitions and formulas.","Test my understanding with five progressive questions, one at a time."])[i])}><span className="suggestion-icon">{s.icon}</span><span><b>{s.title}</b><small>{s.desc}</small></span><ArrowUp size={15} className="suggestion-arrow"/></button>)}</div><div className="capabilities"><span><Sparkles size={14}/> Thoughtful by design</span><i/><span><Layers3 size={14}/> Multimodal workspace</span><i/><span><Zap size={14}/> Built to move ideas forward</span></div></>}
        </div>
        }
        {workspaceView !== "chat" && <section className="workspace-panel">
          <div className="workspace-heading"><div><span className="eyebrow">{workspaceView === "library" ? "YOUR FILE SPACE" : "YOUR WORKSPACE"}</span><h1>{workspaceView === "library" ? "مكتبتك" : "مشاريعك"}</h1><p>{workspaceView === "library" ? "اجمع ملفاتك ومستنداتك ووسائطك في مكان واحد." : "نظّم أفكارك وأعمالك ومشاريعك القادمة."}</p></div>
          {workspaceView === "library" ? <label className="workspace-primary"><Plus size={16}/> {workspaceBusy ? "جارٍ الرفع…" : "رفع ملفات"}<input type="file" multiple hidden accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt,.md,.csv,.json,.xlsx,.pptx" disabled={workspaceBusy} onChange={e=>{if(e.target.files) uploadLibraryFiles(e.target.files);e.currentTarget.value="";}}/></label> : <button className="workspace-primary" onClick={createProject} disabled={workspaceBusy}><FolderPlus size={16}/> مشروع جديد</button>}
          </div>
          {workspaceNotice && <div className="workspace-notice">{workspaceNotice}</div>}
          {!authUser && <div className="workspace-empty"><LockKeyhole size={26}/><b>سجّل الدخول لتفعيل {workspaceView === "library" ? "المكتبة" : "المشاريع"}</b><p>سيتم حفظ ملفاتك ومشاريعك في حسابك ومزامنتها بين أجهزتك.</p><button onClick={()=>setAuthOpen(true)}>تسجيل الدخول</button></div>}
          {authUser && workspaceView === "library" && <div className="workspace-grid">{libraryItems.map(item=><article className="workspace-card" key={item.id}><div className="workspace-file-icon">{item.mime_type.startsWith("image/")?<ImageIcon/>:item.mime_type.startsWith("video/")?<FileVideo/>:item.mime_type.startsWith("audio/")?<Music/>:<FileText/>}</div><b title={item.name}>{item.name}</b><small>{(item.size/1024/1024).toFixed(2)} MB · {new Date(item.created_at).toLocaleDateString()}</small><div className="workspace-card-actions"><button onClick={()=>openLibraryItem(item)}><ExternalLink size={14}/> فتح</button><button onClick={()=>deleteLibraryItem(item)} aria-label="حذف"><Trash2 size={14}/></button></div></article>)}
          {!libraryItems.length && <div className="workspace-empty"><FileText size={27}/><b>مكتبتك لسه فاضية</b><p>ارفع صور أو فيديوهات أو ملفات أو تسجيلات صوتية للرجوع إليها لاحقًا.</p></div>}</div>}
          {authUser && workspaceView === "projects" && <div className="workspace-grid">{projectItems.map(project=><article className="workspace-card project-card" key={project.id}><div className="workspace-file-icon"><Layers3/></div><b>{project.name}</b><small>تم الإنشاء {new Date(project.created_at).toLocaleDateString()}</small><p>{project.description || "مساحة عمل جديدة — أضف تفاصيل مشروعك لاحقًا."}</p><div className="workspace-card-actions"><button onClick={()=>editProject(project)} disabled={workspaceBusy}><FileText size={14}/> تعديل الوصف</button><button onClick={()=>deleteProject(project)} disabled={workspaceBusy} aria-label="حذف المشروع"><Trash2 size={14}/> حذف</button></div></article>)}
          {!projectItems.length && <div className="workspace-empty"><FolderPlus size={27}/><b>ابدأ أول مشروع</b><p>أنشئ مساحة مستقلة لتنظيم أفكارك وملفاتك.</p><button onClick={createProject}>إنشاء مشروع</button></div>}</div>}
        </section>}
        <aside className="web-insights-panel"><div className="insights-title"><span>EMP AI Workspace</span><small>YOUR INTELLIGENCE HUB</small></div><div className="insights-tabs"><span className="selected">Overview</span><span>Tools</span><span>About</span></div><article className="insight-card insight-engine"><div className="insight-card-icon"><Sparkles size={19}/></div><div><b>AI Engine</b><small><i/> Connected and ready</small></div></article><article className="insight-card"><div className="insight-card-icon blue"><GraduationCap size={19}/></div><div><b>Study & Learn</b><small>Explain · Solve · Practice</small></div></article><article className="insight-card"><div className="insight-card-icon violet"><Code2 size={19}/></div><div><b>Build & Create</b><small>Code · Write · Design</small></div></article><article className="insight-card"><div className="insight-card-icon green"><Layers3 size={19}/></div><div><b>Research & Analyze</b><small>Explore ideas and files</small></div></article><div className="insights-bottom"><span className="insights-dot"/> EMP AI · PERSONAL WORKSPACE <b>v4.0</b></div></aside>
        <footer className="footer"><span>© 2026 EMP AI</span><span>Intelligence, in every form.</span><span>{locale.developed}</span><a href="mailto:hello@empai.example">Contact</a></footer>
      </div>
    </section>
    {settingsOpen && <div className="settings-backdrop" role="presentation" onClick={()=>setSettingsOpen(false)}><section className="settings-modal settings-modal-pro" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={e=>e.stopPropagation()}>
      <header className="settings-head settings-head-pro"><div><span className="settings-kicker"><Sparkles size={12}/> EMP AI · PERSONALIZATION</span><h2 id="settings-title">{activeLanguage==="ar"?"مركز التخصيص":"Personalization center"}</h2><p>{activeLanguage==="ar"?"ظبّط مساحة العمل بالطريقة اللي تناسبك.":"Shape your workspace around the way you think and work."}</p></div><button className="settings-close" onClick={()=>setSettingsOpen(false)} aria-label="Close settings"><X size={18}/></button></header>
      <div className="settings-pro-body">
        <section className="settings-feature">
          <div className="settings-feature-copy"><span className="settings-section-tag">{activeLanguage==="ar"?"المظهر":"APPEARANCE"}</span><h3>{activeLanguage==="ar"?"مساحتك، بطابعك":"Your space. Your style."}</h3><p>{activeLanguage==="ar"?"اختار الوضع اللي يريح عينك أثناء الاستخدام.":"Choose the look that feels right for your workspace."}</p></div>
          <div className="theme-previews">
            <button className={theme==="light"?"theme-preview selected":"theme-preview"} onClick={()=>setTheme("light")} aria-pressed={theme==="light"}><span className="theme-shot light-shot"><i/><i/><i/><b/></span><span><Sun size={14}/> Light</span>{theme==="light"&&<em>✓</em>}</button>
            <button className={theme==="dark"?"theme-preview selected":"theme-preview"} onClick={()=>setTheme("dark")} aria-pressed={theme==="dark"}><span className="theme-shot dark-shot"><i/><i/><i/><b/></span><span><Moon size={14}/> Dark</span>{theme==="dark"&&<em>✓</em>}</button>
          </div>
        </section>
        <div className="settings-pro-grid">
          <section className="settings-group"><div className="settings-group-title"><span className="settings-icon"><Languages size={16}/></span><div><b>{activeLanguage==="ar"?"اللغة":"Language"}</b><small>{activeLanguage==="ar"?"لغة الواجهة والردود":"Interface and response language"}</small></div></div>
            <label className="setting-field"><span>{activeLanguage==="ar"?"لغة الواجهة":"Interface language"}</span><select value={language} onChange={e=>changeLanguage(e.target.value)}>{languageOptions.map(option=><option key={option.code} value={option.code}>{option.label}</option>)}</select></label>
            <label className="setting-field"><span>{activeLanguage==="ar"?"لغة إجابات الذكاء الاصطناعي":"AI response language"}</span><select value={responseLanguage} onChange={e=>setResponseLanguage(e.target.value)}>{[{code:"auto",label:"🌐 Auto detect"},...responseLanguageOptions].map(option=><option key={option.code} value={option.code}>{option.label}</option>)}</select></label>
          </section>
          <section className="settings-group"><div className="settings-group-title"><span className="settings-icon violet"><Sparkles size={16}/></span><div><b>{activeLanguage==="ar"?"أسلوب الإجابة":"Response style"}</b><small>{activeLanguage==="ar"?"تحكم في شكل وعمق الإجابة":"Control answer depth and presentation"}</small></div></div>
            <label className="setting-field"><span>{activeLanguage==="ar"?"مستوى التفصيل":"Answer detail"}</span><select value={detailLevel} onChange={e=>setDetailLevel(e.target.value)}><option value="concise">Concise / مختصر</option><option value="balanced">Balanced / متوازن</option><option value="detailed">Detailed / مفصل</option></select></label>
            <div className="setting-field"><span>{activeLanguage==="ar"?"الشرح البصري":"Visual explanations"}</span><button className={`setting-toggle ${visualMode?"on":""}`} role="switch" aria-checked={visualMode} onClick={()=>setVisualMode(v=>!v)}><i/>{visualMode?(activeLanguage==="ar"?"مفعّل":"Enabled"):(activeLanguage==="ar"?"متوقف":"Off")}</button><small>{activeLanguage==="ar"?"اطلب رسومات ومخططات توضيحية عند الحاجة.":"Use labeled diagrams when they help explain a topic."}</small></div>
          </section>
          <section className="settings-group"><div className="settings-group-title"><span className="settings-icon amber"><Type size={16}/></span><div><b>{activeLanguage==="ar"?"سهولة القراءة":"Reading comfort"}</b><small>{activeLanguage==="ar"?"اختار حجم النص المناسب":"Adjust the interface text size"}</small></div></div>
            <div className="setting-field"><span>{activeLanguage==="ar"?"حجم الخط":"Text size"}</span><div className="font-size-choices"><button className={fontScale==="small"?"active":""} onClick={()=>setFontScale("small")}>A−</button><button className={fontScale==="normal"?"active":""} onClick={()=>setFontScale("normal")}>A</button><button className={fontScale==="large"?"active":""} onClick={()=>setFontScale("large")}>A+</button></div></div>
          </section>
          <section className="settings-group"><div className="settings-group-title"><span className="settings-icon green"><Volume2 size={16}/></span><div><b>{activeLanguage==="ar"?"الصوت":"Voice"}</b><small>{activeLanguage==="ar"?"استمع إلى ردود EMP AI":"Listen to EMP AI responses"}</small></div></div>
            <div className="setting-field"><span>{activeLanguage==="ar"?"قراءة الردود بصوت":"Read answers aloud"}</span><button className={`setting-toggle ${voiceReplies?"on":""}`} role="switch" aria-checked={voiceReplies} onClick={()=>{setVoiceReplies(v=>!v);if(voiceReplies&&"speechSynthesis" in window)window.speechSynthesis.cancel();}}><i/>{voiceReplies?(activeLanguage==="ar"?"مفعّل":"Enabled"):(activeLanguage==="ar"?"متوقف":"Off")}</button><small>{activeLanguage==="ar"?"يمكنك تغيير ذلك في أي وقت من شريط الكتابة.":"You can also control voice from the chat composer."}</small></div>
            <label className="setting-field"><span>{activeLanguage==="ar"?"صوت EMP AI":"EMP AI voice"}</span><select value={selectedVoiceURI} onChange={e=>setSelectedVoiceURI(e.target.value)}><option value="">{activeLanguage==="ar"?"تلقائي حسب اللغة":"Auto by language"}</option>{speechVoices.map(voice=><option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} · {voice.lang}</option>)}</select><small>{activeLanguage==="ar"?"الأصوات المتاحة تختلف حسب الجهاز واللغات المثبتة.":"Available voices depend on your device and installed languages."}</small></label>
            <label className="setting-field"><span>{activeLanguage==="ar"?"لغة التعرّف على الكلام":"Speech recognition language"}</span><select value={recognitionLocale} onChange={e=>setRecognitionLocale(e.target.value)}><option value="auto">Auto / تلقائي</option><option value="ar-EG">العربية · مصر</option><option value="ar-SA">العربية · السعودية</option><option value="ar-AE">العربية · الإمارات</option><option value="ar-JO">العربية · الأردن</option><option value="ar-LB">العربية · لبنان</option><option value="ar-MA">العربية · المغرب</option><option value="en-US">English · US</option><option value="en-GB">English · UK</option></select><small>{activeLanguage==="ar"?"اختيار اللهجة يوجّه التعرّف؛ وEMP AI يحاول مجاراة لهجتك من كلامك نفسه.":"This guides speech recognition; EMP AI also adapts to the dialect it detects in your words."}</small></label>
          </section>
        </div>
      </div>
      <footer className="settings-foot settings-foot-pro"><span><ShieldCheck size={14}/> {activeLanguage==="ar"?"تُحفظ تفضيلاتك على هذا الجهاز تلقائيًا.":"Your preferences are saved on this device."}</span><button onClick={()=>setSettingsOpen(false)}>{activeLanguage==="ar"?"تم":"Done"} <ArrowUp size={14}/></button></footer>
    </section></div>}{authOpen && <div className="auth-backdrop" role="presentation" onClick={()=>setAuthOpen(false)}><section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={e=>e.stopPropagation()}><button className="auth-close" onClick={()=>setAuthOpen(false)} aria-label="Close"><X size={18}/></button><div className="auth-mark"><Sparkles size={21}/></div><h2 id="auth-title">{authMode==="signup"?"Create your EMP AI account":"Welcome back"}</h2><p>{authMode==="signup"?"Your conversations will sync across devices.":"Sign in to sync your conversations across devices."}</p><div className="auth-oauth"><button type="button" disabled={authBusy||!supabase} onClick={()=>signInWithProvider("google")}><span className="oauth-google">G</span><span>Continue with Google</span></button><button type="button" disabled={authBusy||!supabase} onClick={()=>signInWithProvider("github")}><Github size={18}/><span>Continue with GitHub</span></button></div><div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div><label>Email<input type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label><label>Password<input type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="At least 6 characters" autoComplete={authMode==="signup"?"new-password":"current-password"}/></label>{authMessage&&<div className="auth-message">{authMessage}</div>}<button className="auth-submit" disabled={authBusy||!authEmail.trim()||authPassword.length<6} onClick={submitAuth}>{authBusy?"Please wait…":authMode==="signup"?"Create account":"Sign in"}</button><button className="auth-switch" onClick={()=>{setAuthMode(authMode==="signup"?"signin":"signup");setAuthMessage("");}}>{authMode==="signup"?"Already have an account? Sign in":"New to EMP AI? Create an account"}</button>{!supabase&&<small className="auth-config-note">Supabase environment variables are not configured yet.</small>}</section></div>}
  {ageRequired && authUser && <div className="auth-backdrop age-gate-backdrop" role="presentation"><section className="auth-modal age-gate-modal" role="dialog" aria-modal="true" aria-labelledby="age-gate-title"><div className="auth-mark"><ShieldCheck size={21}/></div><h2 id="age-gate-title">أكمل بيانات العمر</h2><p>أدخل تاريخ ميلادك لتفعيل إعدادات الأمان المناسبة لعمرك. لن تتمكن من إرسال الرسائل قبل إكمال هذه الخطوة.</p><label>تاريخ الميلاد<input type="date" value={birthDate} max={new Date().toISOString().slice(0,10)} onChange={e=>setBirthDate(e.target.value)} required/></label>{ageMessage&&<div className="auth-message">{ageMessage}</div>}<button className="auth-submit" disabled={ageBusy||!birthDate} onClick={saveBirthDate}>{ageBusy?"جارٍ الحفظ…":"حفظ ومتابعة"}</button></section></div>}
  </main>;
}
