"use client";
import { useState } from "react";
import { ArrowUp, Sparkles, Paperclip, Image as ImageIcon, Mic, Plus, Menu, MessageSquare, Compass, Code2, FileText, ChevronDown, Globe2, Zap, ShieldCheck, Layers3, X, User } from "lucide-react";

const suggestions = [
  { icon: <FileText size={18}/>, title: "Understand a document", desc: "Summarize, extract, and explain files" },
  { icon: <ImageIcon size={18}/>, title: "Explore an image", desc: "Analyze visuals and get insights" },
  { icon: <Code2 size={18}/>, title: "Build something", desc: "Plan, write, and debug code" },
  { icon: <Compass size={18}/>, title: "Research a topic", desc: "Explore ideas and compare options" },
];

export default function Home() {
  const [prompt,setPrompt] = useState("");
  const [question,setQuestion] = useState("");
  const [answer,setAnswer] = useState("");
  const [busy,setBusy] = useState(false);
  const [menu,setMenu] = useState(false);
  const [error,setError] = useState("");
  const [started,setStarted] = useState(false);

  async function send(value=prompt) {
    const text=value.trim();
    if(!text || busy) return;
    setQuestion(text);
    setPrompt("");
    setAnswer("");
    setError("");
    setStarted(true);
    setBusy(true);
    try {
      const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text})});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error||"Something went wrong");
      setAnswer(data.text||"No response received.");
    } catch(e) {
      setError(e instanceof Error?e.message:"Unable to reach EMP AI.");
    } finally {
      setBusy(false);
    }
  }

  function newChat() {
    setPrompt(""); setQuestion(""); setAnswer(""); setError(""); setStarted(false); setMenu(false);
  }

  return <main className="shell">
    <aside className={menu?"sidebar open":"sidebar"}>
      <div className="brand"><div className="brand-mark"><span>✳</span></div><div><b>EMP <i>AI</i></b><small>THINK BEYOND</small></div><button className="mobile-close" onClick={()=>setMenu(false)}><X size={18}/></button></div>
      <button className="new-chat" onClick={newChat}><Plus size={17}/> New conversation <span>⌘ K</span></button>
      <div className="side-label">WORKSPACE</div>
      <nav><button className="nav-active" onClick={()=>{setStarted(false);setMenu(false)}}><MessageSquare size={17}/> Chat <span className="nav-dot"/></button><button onClick={()=>{setMenu(false);setError("Explore is coming soon.")}}><Compass size={17}/> Explore</button><button onClick={()=>setError("Projects are coming soon.")}><Layers3 size={17}/> Projects <span className="soon">SOON</span></button><button onClick={()=>setError("Library is coming soon.")}><FileText size={17}/> Library <span className="soon">SOON</span></button></nav>
      <div className="side-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Zap size={17}/></div><b>Your ideas, amplified.</b><p>Your AI workspace starts here.</p><div className="upgrade-line"/></div><div className="profile"><div className="avatar">E</div><div><b>EMP AI User</b><small>Free workspace</small></div><ChevronDown size={16}/></div></div>
    </aside>
    {menu&&<button className="scrim" onClick={()=>setMenu(false)} aria-label="Close menu"/>}
    <section className="main-area">
      <header className="topbar"><button className="menu-toggle" onClick={()=>setMenu(true)}><Menu size={20}/></button><div className="crumb">Workspace <span>/</span> <b>{started?"Chat":"New conversation"}</b></div><div className="top-actions"><span className="status"><span/> Systems ready</span><button className="icon-button" aria-label="Language"><Globe2 size={17}/></button><button className="sign-in">Sign in</button></div></header>
      <div className={started?"content chat-content":"content"}>
        {!started&&<><div className="hero-orb orb-one"/><div className="hero-orb orb-two"/><div className="hero-orb orb-three"/></>}
        <div className={started?"hero chat-hero":"hero"}>
          {!started&&<div className="hero-intro">
            <div className="eyebrow"><span className="eyebrow-spark"><Sparkles size={13}/></span> YOUR INTELLIGENCE, EXPANDED <span className="eyebrow-line"/></div>
            <h1>Make room for<br/><span>what&apos;s possible.</span></h1>
            <p className="hero-copy">One thoughtful space for your questions, ideas, files, and the work that moves you forward.</p>
          </div>}
          {started&&<div className="conversation" aria-live="polite">
            <div className="user-message"><span className="message-avatar"><User size={16}/></span><div><b>You</b><p>{question}</p></div></div>
            {(answer||busy||error)&&<div className="assistant-message"><span className="answer-logo"><Sparkles size={15}/></span><div className="assistant-body"><b>EMP AI</b>{busy?<div className="loading-note"><span className="spinner"/> EMP AI is thinking…</div>:error?<div className="error-note">{error}</div>:<div className="answer-text">{answer}</div>}</div></div>}
            {answer&&<button className="try-again" onClick={()=>send(question)}>Regenerate response</button>}
          </div>}
          <div className="composer-wrap">
            <div className="composer"><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}}} placeholder="Ask EMP AI anything..." rows={2}/><div className="composer-tools"><div className="tool-group"><button title="Attach a file"><Paperclip size={17}/><span>Attach</span></button><button title="Image input"><ImageIcon size={17}/><span>Image</span></button><button title="Voice input"><Mic size={17}/><span>Voice</span></button></div><button className="send" onClick={()=>send()} disabled={!prompt.trim()||busy} aria-label="Send message">{busy?<span className="spinner"/>:<ArrowUp size={19}/>}</button></div></div>
            <div className="composer-foot"><span><ShieldCheck size={13}/> Your workspace, your pace</span><span>Enter to send · Shift + Enter for a new line</span></div>
          </div>
          {!started&&<><div className="suggestion-heading">A GOOD PLACE TO START <span/></div><div className="suggestions">{suggestions.map((s,i)=><button className="suggestion" key={s.title} onClick={()=>send(["Help me understand a document and extract its key ideas.","Analyze an image and explain what it shows.","Help me build a small software project step by step.","Research an interesting topic and compare different perspectives."][i])}><span className="suggestion-icon">{s.icon}</span><span><b>{s.title}</b><small>{s.desc}</small></span><ArrowUp size={15} className="suggestion-arrow"/></button>)}</div><div className="capabilities"><span><Sparkles size={14}/> Thoughtful by design</span><i/><span><Layers3 size={14}/> Multimodal workspace</span><i/><span><Zap size={14}/> Built to move ideas forward</span></div></>}
        </div>
        <footer className="footer"><span>© 2026 EMP AI</span><span>Intelligence, in every form.</span><span>Developed by Youssef Ali</span><a href="mailto:hello@empai.example">Contact</a></footer>
      </div>
    </section>
  </main>;
}
