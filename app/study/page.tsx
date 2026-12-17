"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, BookOpen, Brain, CalendarDays, Camera, Check,
  ChevronLeft, Clock3, FileText, Flame, GraduationCap, Library, ListChecks,
  MessageCircle, Pause, Play, Plus, RotateCcw, Send, Sparkles,
  Target, TimerReset, Trophy, Volume2, X
} from "lucide-react";
import "./study.css";

type Tab = "dashboard" | "library" | "tutor" | "exams" | "vision";
type ChatItem = { role: "user" | "assistant"; content: string };

const subjects = [
  { name: "الفيزياء", detail: "القوانين والمسائل", color: "violet", icon: "⚛" },
  { name: "الكيمياء", detail: "المعادلات والتفاعلات", color: "teal", icon: "🧪" },
  { name: "الرياضيات", detail: "التدريبات والتطبيقات", color: "blue", icon: "∑" },
  { name: "اللغة العربية", detail: "النحو والبلاغة", color: "amber", icon: "أ" },
];

const quickPrompts = [
  "لخّص الدرس في نقاط",
  "استخرج أهم التعريفات والقوانين",
  "اشرح لي بالعامية كأني مبتدئ",
  "أنشئ أسئلة متوقعة على الدرس",
  "حوّل الدرس إلى خريطة ذهنية",
];

const tasksSeed = [
  "مراجعة قوانين الحركة",
  "حل 10 أسئلة على الدرس",
  "مراجعة ملخص الكيمياء",
];

export default function StudyWorkspace() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [breakMode, setBreakMode] = useState(false);
  const [tasks, setTasks] = useState(tasksSeed.map((title, id) => ({ id, title, done: false })));
  const [taskDraft, setTaskDraft] = useState("");
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [cacheReady, setCacheReady] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeSubject, setActiveSubject] = useState("الفيزياء");
  const [difficulty, setDifficulty] = useState("متوسط");
  const [flashIndex, setFlashIndex] = useState(0);
  const [flashBack, setFlashBack] = useState(false);
  const [savedNotes, setSavedNotes] = useState<string[]>([]);
  const [studyMinutes, setStudyMinutes] = useState(0);
  const imageRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("emp-study-messages");
    if (saved) {
      try { setMessages(JSON.parse(saved) as ChatItem[]); } catch { /* ignore old cache */ }
    }
    const notes = localStorage.getItem("emp-study-notes");
    if (notes) {
      try { setSavedNotes(JSON.parse(notes) as string[]); } catch { /* ignore old cache */ }
    }
    const savedTasks = localStorage.getItem("emp-study-tasks");
    if (savedTasks) {
      try {
        const parsed = JSON.parse(savedTasks);
        if (Array.isArray(parsed)) setTasks(parsed.filter((item) => item && typeof item.id === "number" && typeof item.title === "string" && typeof item.done === "boolean").slice(0, 100));
      } catch { /* ignore invalid task cache */ }
    }
    const savedMinutes = Number(localStorage.getItem("emp-study-minutes"));
    if (Number.isFinite(savedMinutes) && savedMinutes >= 0) setStudyMinutes(Math.floor(savedMinutes));
    const savedSubject = localStorage.getItem("emp-study-active-subject");
    if (savedSubject && subjects.some((subject) => subject.name === savedSubject)) setActiveSubject(savedSubject);
    setCacheReady(true);
  }, []);

  useEffect(() => {
    if (!cacheReady) return;
    localStorage.setItem("emp-study-messages", JSON.stringify(messages.slice(-60)));
  }, [messages, cacheReady]);

  useEffect(() => {
    if (!cacheReady) return;
    localStorage.setItem("emp-study-notes", JSON.stringify(savedNotes));
  }, [savedNotes, cacheReady]);

  useEffect(() => {
    if (!cacheReady) return;
    localStorage.setItem("emp-study-tasks", JSON.stringify(tasks));
    localStorage.setItem("emp-study-minutes", String(studyMinutes));
    localStorage.setItem("emp-study-active-subject", activeSubject);
  }, [tasks, studyMinutes, activeSubject, cacheReady]);

  function addTask() {
    const title = taskDraft.trim();
    if (!title) return;
    setTasks((items) => [...items, { id: Date.now(), title: title.slice(0, 100), done: false }].slice(-100));
    setTaskDraft("");
  }

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeconds((current) => {
        if (current <= 1) {
          setRunning(false);
          if (!breakMode) setStudyMinutes((value) => value + 25);
          setNotice(breakMode ? "انتهت الراحة. جاهز لجلسة تركيز جديدة؟" : "أحسنت! انتهت جلسة التركيز. خذ راحة قصيرة.");
          setBreakMode((value) => !value);
          return breakMode ? 25 * 60 : 5 * 60;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, breakMode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const completed = tasks.filter((task) => task.done).length;
  const timerLabel = useMemo(() => {
    const mm = Math.floor(seconds / 60).toString().padStart(2, "0");
    const ss = (seconds % 60).toString().padStart(2, "0");
    return mm + ":" + ss;
  }, [seconds]);

  async function askTutor(text: string, images?: string[]) {
    const clean = text.trim();
    if ((!clean && !images?.length) || busy) return;
    const userMessage: ChatItem = { role: "user", content: clean || "حلّل الصورة المرفقة واشرحها خطوة بخطوة." };
    const previous = messages.slice(-12);
    setMessages((items) => [...items, userMessage]);
    setPrompt("");
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          messages: previous,
          agent: "tutor",
          images: images || [],
          knowledge: "أنت مدرس EMP Learn. اشرح بالعربية بوضوح، خطوة بخطوة، وميّز بين ما هو مؤكد وما يحتاج إلى مصدر. لا تدّعِ أن الإجابة مستخرجة من ملفات لم تُرفع."
        }),
        signal: AbortSignal.timeout(45000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذر الحصول على إجابة من المحرك.");
      setMessages((items) => [...items, { role: "assistant", content: String(data.text || "لم يصل رد من المحرك.") }]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "حدث خطأ غير متوقع. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  async function analyzeImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("اختر صورة بصيغة مدعومة.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setNotice("حجم الصورة أكبر من 12 ميجابايت. اختر صورة أصغر.");
      return;
    }
    try {
      if (typeof createImageBitmap !== "function") throw new Error("المتصفح لا يدعم تجهيز الصور. جرّب صورة أصغر.");
      const bitmap = await createImageBitmap(file);
      let dataUrl = "";
      try {
        const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("تعذر تجهيز الصورة للتحليل.");
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        let quality = 0.82;
        let blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("تعذر ضغط الصورة.")), "image/jpeg", quality));
        while (blob.size > 1_800_000 && quality > 0.46) {
          quality -= 0.12;
          blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("تعذر ضغط الصورة.")), "image/jpeg", quality));
        }
        if (blob.size > 1_800_000) throw new Error("الصورة كبيرة بعد الضغط. جرّب صورة أصغر.");
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
          reader.onerror = () => reject(new Error("تعذر قراءة الصورة."));
          reader.readAsDataURL(blob);
        });
      } finally {
        bitmap.close();
      }
      if (dataUrl) {
        setTab("tutor");
        void askTutor("حلّل المسألة في الصورة. اشرح المعطيات والقانون والخطوات، ثم تحقق من النتيجة.", [dataUrl]);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "تعذر تجهيز الصورة.");
    }
  }

  const tabs: { id: Tab; label: string; icon: typeof Brain }[] = [
    { id: "dashboard", label: "الرئيسية", icon: Target },
    { id: "library", label: "المكتبة", icon: Library },
    { id: "tutor", label: "المعلم", icon: MessageCircle },
    { id: "exams", label: "الاختبارات", icon: ListChecks },
    { id: "vision", label: "الكاميرا", icon: Camera },
  ];

  return (
    <main className="study-app" dir="rtl">
      <header className="study-topbar">
        <a className="study-brand" href="/" aria-label="EMP AI">
          <span className="study-brand-mark">E</span>
          <span><b>EMP AI</b><small>STUDY SPACE</small></span>
        </a>
        <div className="study-top-actions">
          <span className="study-engine"><i /> المحرك متصل بالواجهة</span>
          <a href="/" className="study-back"><ArrowLeft size={15} /> مساحة EMP AI</a>
        </div>
      </header>

      <div className="study-layout">
        <aside className="study-rail">
          <div className="study-rail-label">مساحة المذاكرة</div>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} className={tab === id ? "study-rail-item active" : "study-rail-item"} onClick={() => setTab(id)}>
              <Icon size={18} /><span>{label}</span>
            </button>
          ))}
          <div className="study-rail-note"><Sparkles size={16} /><span>ذاكر بذكاء، وراجع باستمرار.</span></div>
        </aside>

        <section className="study-main">
          {notice && <div className="study-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="إغلاق"><X size={15}/></button></div>}

          {tab === "dashboard" && (
            <>
              <div className="study-heading">
                <div><span className="study-eyebrow">مساحة التعلم الذكي</span><h1>أهلاً بك في جلسة مذاكرتك</h1><p>رتّب يومك، ركّز في هدف واحد، واترك لـ EMP AI مساعدتك في الفهم والمراجعة.</p></div>
                <div className="study-date"><CalendarDays size={16}/> خطتك الدراسية</div>
              </div>
              <div className="study-stats">
                <article className="study-stat"><span className="study-stat-icon indigo"><Clock3 size={18}/></span><small>وقت التركيز المسجل</small><b>{studyMinutes} دقيقة</b><em>من هذه الجلسة</em></article>
                <article className="study-stat"><span className="study-stat-icon teal"><Flame size={18}/></span><small>سلسلة المذاكرة</small><b>ابدأ اليوم</b><em>سجّل تقدمك يومياً</em></article>
                <article className="study-stat"><span className="study-stat-icon amber"><Trophy size={18}/></span><small>نقاط الإنجاز</small><b>{completed * 10} XP</b><em>من مهام اليوم</em></article>
              </div>
              <div className="study-dashboard-grid">
                <section className="study-panel timer-panel">
                  <div className="study-panel-head"><div><span className="study-eyebrow">FOCUS TIMER</span><h2>{breakMode ? "وقت الراحة" : "جلسة تركيز"}</h2></div><span className="study-pill"><TimerReset size={14}/> بومودورو</span></div>
                  <div className="study-clock"><div className="study-clock-inner"><span>{timerLabel}</span><small>{breakMode ? "استرح قليلاً" : "ركّز على مهمة واحدة"}</small></div></div>
                  <div className="study-timer-actions">
                    <button className="study-primary-btn" onClick={() => setRunning((value) => !value)}>{running ? <Pause size={16}/> : <Play size={16}/>} {running ? "إيقاف مؤقت" : "ابدأ التركيز"}</button>
                    <button className="study-icon-btn" onClick={() => { setRunning(false); setBreakMode(false); setSeconds(25 * 60); }} aria-label="إعادة ضبط"><RotateCcw size={17}/></button>
                  </div>
                  <p className="study-hint">25 دقيقة تركيز · 5 دقائق راحة</p>
                </section>

                <section className="study-panel tasks-panel">
                  <div className="study-panel-head"><div><span className="study-eyebrow">TODAY'S PLAN</span><h2>مهام اليوم</h2></div><span className="study-count">{completed}/{tasks.length}</span></div>
                  <div className="study-progress"><span style={{ width: (tasks.length ? completed / tasks.length * 100 : 0) + "%" }}/></div>
                  <div className="study-task-list">
                    {tasks.map((task) => <label key={task.id} className={task.done ? "study-task done" : "study-task"}><input type="checkbox" checked={task.done} onChange={() => setTasks((items) => items.map((item) => item.id === task.id ? { ...item, done: !item.done } : item))}/><span className="study-check"><Check size={13}/></span><span>{task.title}</span></label>)}
                  </div>
                  <form className="study-add-task" onSubmit={(event) => { event.preventDefault(); addTask(); }}><input value={taskDraft} onChange={(event) => setTaskDraft(event.target.value)} maxLength={100} placeholder="اكتب مهمة جديدة..." aria-label="مهمة جديدة"/><button type="submit" disabled={!taskDraft.trim()}><Plus size={15}/> أضف</button></form>
                </section>
              </div>
              <div className="study-section-head"><div><span className="study-eyebrow">YOUR SUBJECTS</span><h2>موادك الدراسية</h2></div><button className="study-text-btn" onClick={() => setTab("library")}>فتح المكتبة <ChevronLeft size={16}/></button></div>
              <div className="study-subject-grid">
                {subjects.map((subject) => <button key={subject.name} className="study-subject-card" onClick={() => { setActiveSubject(subject.name); setTab("library"); }}><span className={"study-subject-icon " + subject.color}>{subject.icon}</span><span><b>{subject.name}</b><small>{subject.detail}</small></span><ChevronLeft size={17}/></button>)}
              </div>
              <button className="study-resume-card" onClick={() => setTab("tutor")}><span className="study-resume-icon"><BookOpen size={21}/></span><span><small>تابع مذاكرتك</small><b>افتح غرفة المذاكرة الذكية</b><em>اسأل EMP AI عن أي نقطة تحتاج توضيحاً</em></span><ChevronLeft size={20}/></button>
            </>
          )}

          {tab === "library" && (
            <>
              <div className="study-heading"><div><span className="study-eyebrow">SMART LIBRARY</span><h1>مكتبة المواد</h1><p>مساحة منظمة لكل مادة. اختر مادة للانتقال إلى مساعدها الدراسي.</p></div><span className="study-date"><Library size={16}/> مكتبتك</span></div>
              <div className="study-subject-grid library-grid">
                {subjects.map((subject) => <button key={subject.name} className={"study-subject-card library-subject " + (activeSubject === subject.name ? "selected" : "")} onClick={() => setActiveSubject(subject.name)}><span className={"study-subject-icon " + subject.color}>{subject.icon}</span><span><b>{subject.name}</b><small>{subject.detail}</small></span><ChevronLeft size={17}/></button>)}
              </div>
              <section className="study-panel library-detail"><div className="study-panel-head"><div><span className="study-eyebrow">SUBJECT WORKSPACE</span><h2>{activeSubject}</h2></div><span className="study-pill">مساحة مستقلة</span></div><div className="study-empty"><FileText size={27}/><b>ابدأ بإضافة مصادر المادة</b><p>رفع ملفات PDF وWord والصوت وربطها بذاكرة المادة يحتاج إعداد تخزين وفهرسة آمن على الخادم. الواجهة جاهزة للمرحلة التالية.</p><button className="study-primary-btn" onClick={() => setNotice("سيتم ربط رفع الملفات وتوثيق الصفحات بمحرك المعرفة في المرحلة التالية.")}><Plus size={16}/> إضافة مصدر</button></div></section>
              {savedNotes.length > 0 && <section className="study-panel library-detail"><div className="study-panel-head"><h2>ملخصاتي المحفوظة</h2><span className="study-count">{savedNotes.length}</span></div>{savedNotes.map((note, i) => <p className="study-saved-note" key={i}>{note}</p>)}</section>}
            </>
          )}

          {tab === "tutor" && (
            <>
              <div className="study-heading tutor-heading"><div><span className="study-eyebrow">AI STUDY ROOM</span><h1>غرفة المذاكرة الذكية</h1><p>اسأل، اطلب تبسيطاً، أو حوّل الدرس إلى تدريب سريع.</p></div><span className="study-ai-badge"><Sparkles size={16}/> EMP Tutor</span></div>
              <div className="study-quick-prompts">{quickPrompts.map((item) => <button key={item} onClick={() => void askTutor(item)} disabled={busy}>{item}</button>)}</div>
              <section className="study-panel tutor-panel">
                <div className="study-chat-list">
                  {messages.length === 0 && <div className="study-chat-empty"><span><GraduationCap size={26}/></span><b>نبدأ منين النهارده؟</b><p>اختر أمراً سريعاً أو اكتب سؤالك، وسأساعدك في فهمه خطوة بخطوة.</p></div>}
                  {messages.map((message, index) => <article className={"study-message " + message.role} key={index}><span className="study-message-avatar">{message.role === "assistant" ? <Sparkles size={16}/> : "أنت"}</span><div><b>{message.role === "assistant" ? "EMP Tutor" : "أنت"}</b><p>{message.content}</p>{message.role === "assistant" && <div className="study-message-actions"><button onClick={() => setSavedNotes((items) => [...items, message.content])}>احفظ في الملخص</button><button onClick={() => void askTutor("بسّط إجابتك السابقة أكثر، واستخدم مثالاً من الحياة اليومية.")}>بسّط أكتر</button><button onClick={() => void askTutor("أعطني مثالاً محلولاً يوضح الفكرة السابقة.")}>أعطني مثال</button></div>}</div></article>)}
                  {busy && <div className="study-thinking"><span className="study-spinner"/> EMP AI يجهّز الشرح...</div>}
                  <div ref={chatEndRef}/>
                </div>
                <div className="study-composer"><textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void askTutor(prompt); } }} placeholder="اكتب سؤالك الدراسي هنا..." rows={2}/><div className="study-composer-bottom"><span>الإرسال بـ Enter · سطر جديد بـ Shift + Enter</span><button className="study-send-btn" onClick={() => void askTutor(prompt)} disabled={busy || !prompt.trim()}><Send size={16}/></button></div></div>
              </section>
            </>
          )}

          {tab === "exams" && (
            <>
              <div className="study-heading"><div><span className="study-eyebrow">EXAM & REVIEW HUB</span><h1>مركز الاختبارات والمراجعة</h1><p>أنشئ تدريباً من موضوع تختاره، وراجع البطاقات المحفوظة.</p></div><span className="study-date"><ListChecks size={16}/> تدريب ذكي</span></div>
              <section className="study-panel exam-builder"><span className="study-eyebrow">SMART QUIZ GENERATOR</span><h2>أنشئ اختباراً تدريبياً</h2><label className="study-field-label">المادة</label><select value={activeSubject} onChange={(event) => setActiveSubject(event.target.value)}>{subjects.map((subject) => <option key={subject.name}>{subject.name}</option>)}</select><label className="study-field-label">مستوى الصعوبة</label><div className="study-difficulty">{["سهل", "متوسط", "نهائي"].map((item) => <button key={item} className={difficulty === item ? "active" : ""} onClick={() => setDifficulty(item)}>{item}</button>)}</div><label className="study-field-label">موضوع الاختبار</label><input id="exam-topic" placeholder="مثال: قوانين نيوتن للحركة"/><button className="study-primary-btn" onClick={() => { const topic = (document.getElementById("exam-topic") as HTMLInputElement | null)?.value || activeSubject; setTab("tutor"); void askTutor("أنشئ اختباراً تدريبياً من 10 أسئلة في " + activeSubject + " حول " + topic + " بمستوى " + difficulty + ". اعرض الأسئلة أولاً ولا تكشف الإجابات إلا بعد محاولتي."); }}><Sparkles size={16}/> ولّد الاختبار باستخدام EMP AI</button></section>
              <section className="study-panel flash-panel"><div className="study-panel-head"><div><span className="study-eyebrow">SPACED REPETITION</span><h2>بطاقات المراجعة</h2></div><span className="study-count">{savedNotes.length} ملخص</span></div>{savedNotes.length ? <><button className="study-flashcard" onClick={() => setFlashBack((value) => !value)}><small>{flashBack ? "محتوى الملخص" : "اضغط لقلب البطاقة"}</small><b>{flashBack ? savedNotes[flashIndex % savedNotes.length] : "ما أهم فكرة تريد تذكرها من هذا الملخص؟"}</b></button><div className="study-flash-actions"><button onClick={() => { setFlashIndex((value) => (value + 1) % savedNotes.length); setFlashBack(false); }}>التالي</button><button onClick={() => setFlashBack((value) => !value)}>اقلب البطاقة</button></div></> : <div className="study-empty"><Brain size={26}/><b>لا توجد بطاقات بعد</b><p>احفظ شرحاً من غرفة المذاكرة ليظهر هنا في مراجعتك.</p></div>}</section>
            </>
          )}

          {tab === "vision" && (
            <>
              <div className="study-heading"><div><span className="study-eyebrow">VISION & VOICE TUTOR</span><h1>الماسح ومحلل المسائل</h1><p>ارفع صورة واضحة لمسألة أو رسم بياني لبدء تحليلها تعليمياً.</p></div><span className="study-ai-badge"><Camera size={16}/> Vision Tutor</span></div>
              <section className="study-panel vision-panel"><div className="study-vision-icon"><Camera size={30}/></div><h2>صوّر المسألة أو ارفع صورة</h2><p>سأحاول قراءة المعطيات وتحديد القانون وشرح خطوات الحل. تأكد أن النص والأرقام واضحة.</p><button className="study-primary-btn" onClick={() => imageRef.current?.click()}><Plus size={17}/> اختيار صورة</button><input ref={imageRef} type="file" accept="image/*" capture="environment" hidden onChange={(event) => void analyzeImage(event.target.files?.[0])}/><small>PNG / JPG · حتى 6 MB</small></section>
              <section className="study-panel voice-panel"><span className="study-vision-icon"><Volume2 size={25}/></span><h2>المراجعة الصوتية</h2><p>واجهة المراجعة الشفهية قيد التجهيز. يمكن استخدام إدخال الصوت في مساحة EMP AI الحالية حتى اكتمال ربط المعلم الصوتي المباشر.</p><a href="/">افتح مساحة EMP AI <ArrowLeft size={15}/></a></section>
            </>
          )}
        </section>
      </div>

      <nav className="study-bottom-nav" aria-label="التنقل الدراسي">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}><Icon size={19}/><span>{label}</span></button>)}
      </nav>
    </main>
  );
}
