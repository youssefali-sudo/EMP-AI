(() => {
"use strict";
const C=window.EMP_CONFIG,$=id=>document.getElementById(id);
const state={session:null,user:null,mode:"signin",chats:[],active:null,busy:false,controller:null,images:[],fileText:"",fileNames:[]};
const uid=()=>crypto.randomUUID();
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const save=()=>localStorage.setItem("emp-native-chats",JSON.stringify(state.chats));
const headers=()=>({apikey:C.supabaseKey,Authorization:"Bearer "+(state.session?.access_token||C.supabaseKey),"Content-Type":"application/json"});
async function supa(path,opts={}){const r=await fetch(C.supabaseUrl+path,{...opts,headers:{...headers(),...(opts.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.msg||d.message||d.error_description||d.error||"Supabase request failed");return d}
function setStatus(t,err=false){$("status").textContent=t;$("status").className="status"+(err?" error":"")}

function versionParts(v){return String(v||"0").split(".").map(x=>parseInt(x,10)||0)}
function isNewerVersion(remote,current){const a=versionParts(remote),b=versionParts(current);for(let i=0;i<Math.max(a.length,b.length);i++){if((a[i]||0)>(b[i]||0))return true;if((a[i]||0)<(b[i]||0))return false}return false}
async function checkForAppUpdate(){
 try{
  const bridge=window.EMP_NATIVE;if(!bridge?.getInfo||!bridge?.notifyUpdate)return;
  const info=await bridge.getInfo();
  const response=await fetch("https://raw.githubusercontent.com/youssefali-sudo/EMP-AI/main/public/app-version.json?ts="+Date.now(),{cache:"no-store"});
  if(!response.ok)return;
  const manifest=await response.json();
  if(manifest.appId!=="com.empai.app"||!manifest.version||!manifest.apkUrl||!isNewerVersion(manifest.version,info.version))return;
  const key="emp-ai-update-notified-"+manifest.version;
  if(localStorage.getItem(key))return;
  const sent=await bridge.notifyUpdate({version:manifest.version,notes:manifest.releaseNotes||"يتوفر إصدار جديد من EMP AI.",apkUrl:manifest.apkUrl});
  if(sent){localStorage.setItem(key,"1");setStatus("يتوفر تحديث جديد: EMP AI "+manifest.version)}
 }catch(e){console.warn("EMP AI update check:",e)}
}


function goBack(){if(!$("chat").classList.contains("hide")){show("welcome");return}if(!$("auth").classList.contains("hide")){show("welcome");return}window.EMP_NATIVE?.exitApp?.()}\n$("chatBack").onclick=()=>show("welcome");\nwindow.addEventListener("emp-ai-native-back",goBack);\nif(window.visualViewport){const updateViewport=()=>document.documentElement.style.setProperty("--emp-viewport-height",Math.round(window.visualViewport.height)+"px");window.visualViewport.addEventListener("resize",updateViewport);window.visualViewport.addEventListener("scroll",updateViewport);updateViewport()}\nfunction setAuthStatus(t,err=false){$("authStatus").textContent=t;$("authStatus").className="status"+(err?" error":"")}
function show(which){["auth","welcome","chat"].forEach(x=>$(x).classList.toggle("hide",x!==which))}
function active(){return state.chats.find(c=>c.id===state.active)}
function markdown(src){
 let s=esc(src);
 s=s.replace(/```([\w+-]*)\n?([\s\S]*?)```/g,(_,lang,code)=>'<pre><code>'+code+'</code></pre>');
 s=s.replace(/`([^`\n]+)`/g,'<code>$1</code>');
 s=s.replace(/^### (.+)$/gm,'<h3>$1</h3>').replace(/^## (.+)$/gm,'<h2>$1</h2>').replace(/^# (.+)$/gm,'<h1>$1</h1>');
 s=s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
 s=s.replace(/^[-*] (.+)$/gm,'• $1');
 return s.replace(/\n/g,"<br>");
}
function render(){
 const c=active();
 $("messages").innerHTML=(c?.messages||[]).map((m,i)=>'<article class="msg '+(m.role==="user"?"user":"assistant")+'">'+(m.role==="assistant"?markdown(m.content):esc(m.content).replace(/\n/g,"<br>"))+(m.role==="assistant"?'<div class="msg-actions"><button data-copy="'+i+'">نسخ الإجابة</button>'+(i===(c.messages.length-1)?'<button data-regenerate>إعادة المحاولة</button>':"")+'<button data-speak="'+i+'">استمع</button>'+'</div>':"")+'</article>').join("");
 $("messages").scrollTop=$("messages").scrollHeight;
 const q=($("historySearch")?.value||"").trim().toLowerCase();
 const sorted=state.chats.slice().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.updatedAt-a.updatedAt);
 $("history").innerHTML=sorted.filter(x=>!q||(x.title||"").toLowerCase().includes(q)||(x.messages||[]).some(m=>String(m.content||"").toLowerCase().includes(q))).map(x=>'<div class="history-item"><button class="ghost" data-chat="'+esc(x.id)+'">'+(x.pinned?"★ ":"")+esc(x.title||"محادثة جديدة")+'</button><button class="ghost pin-small" data-pin-chat="'+esc(x.id)+'" title="تثبيت أو إلغاء التثبيت">'+(x.pinned?"★":"☆")+'</button></div>').join("");
 $("history").querySelectorAll("[data-chat]").forEach(b=>b.onclick=()=>{state.active=b.dataset.chat;const selected=active();$("agent").value=selected?.agent||"general";$("provider").value=selected?.provider||"cloudflare";render()});
 $("history").querySelectorAll("[data-pin-chat]").forEach(b=>b.onclick=()=>{const target=state.chats.find(x=>x.id===b.dataset.pinChat);if(target){target.pinned=!target.pinned;save();render()}});
 $("messages").querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>{const m=active()?.messages[Number(b.dataset.copy)];if(m)navigator.clipboard?.writeText(m.content).then(()=>setStatus("تم نسخ الإجابة")).catch(()=>setStatus("تعذر النسخ",true))});
 $("messages").querySelectorAll("[data-regenerate]").forEach(b=>b.onclick=regenerateLastAnswer);
 $("messages").querySelectorAll("[data-speak]").forEach(b=>b.onclick=()=>speakMessage(Number(b.dataset.speak)));
 $("pinChat").textContent=c?.pinned?"★ مثبتة":"☆ تثبيت";
 $("pinChat").disabled=!c;
}
function speakMessage(index){
 const message=active()?.messages[index];if(!message||message.role!=="assistant")return;
 if(!("speechSynthesis" in window)||!("SpeechSynthesisUtterance" in window))return setStatus("ميزة القراءة الصوتية غير مدعومة على هذا الجهاز.",true);
 if(window.speechSynthesis.speaking){window.speechSynthesis.cancel();setStatus("تم إيقاف القراءة.");return}
 const utterance=new SpeechSynthesisUtterance(message.content);
 utterance.lang=/[\u0600-\u06FF]/.test(message.content)?"ar":"en";
 utterance.rate=1;utterance.pitch=1;
 const voices=window.speechSynthesis.getVoices();
 const voice=voices.find(v=>v.lang.toLowerCase().startsWith(utterance.lang));
 if(voice)utterance.voice=voice;
 utterance.onstart=()=>setStatus("EMP AI يقرأ الإجابة صوتيًا...");
 utterance.onend=()=>setStatus("انتهت القراءة الصوتية.");
 utterance.onerror=()=>setStatus("تعذرت القراءة الصوتية.",true);
 window.speechSynthesis.speak(utterance);
}
function clearAttachments(){state.images=[];state.fileText="";state.fileNames=[];$("fileInput").value="";$("attachmentPreview").textContent=""}
function updateAttachmentPreview(){$("attachmentPreview").textContent=state.fileNames.length?"المرفقات: "+state.fileNames.join("، "):""}
function newChat(){const c={id:uid(),title:"محادثة جديدة",agent:"general",provider:"cloudflare",messages:[],updatedAt:Date.now()};state.chats.unshift(c);state.active=c.id;save();render();$("agent").value="general";$("provider").value="cloudflare";show("chat")}
function storeMessage(role,content){const c=active();if(!c)return;c.messages.push({role,content});if(role==="user"&&c.title==="محادثة جديدة")c.title=content.slice(0,34);c.updatedAt=Date.now();save();render()}
async function syncChats(){if(!state.session)return;try{const rows=await supa("/rest/v1/conversations?select=id,title,agent_id,messages,updated_at&order=updated_at.desc&limit=50");const localById=new Map(state.chats.map(c=>[c.id,c]));const cloud=rows.map(r=>({id:r.id,title:r.title,agent:r.agent_id||"general",provider:localById.get(r.id)?.provider||"cloudflare",pinned:!!localById.get(r.id)?.pinned,messages:Array.isArray(r.messages)?r.messages:[],updatedAt:Date.parse(r.updated_at)||Date.now()}));const ids=new Set(cloud.map(c=>c.id));state.chats=[...cloud,...state.chats.filter(c=>!ids.has(c.id))].slice(0,50);save();const payload=state.chats.map(c=>({id:c.id,user_id:state.user.id,title:c.title,agent_id:c.agent,messages:c.messages,updated_at:new Date(c.updatedAt).toISOString()}));if(payload.length)await supa("/rest/v1/conversations?on_conflict=id",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(payload)});$("sync").textContent="متزامن ☁";render()}catch(e){$("sync").textContent="محلي فقط";setStatus("تعذر مزامنة المحادثات: "+e.message,true)}}
async function auth(){const email=$("email").value.trim(),password=$("password").value;if(!email||password.length<6)return setAuthStatus("أدخل بريدًا صحيحًا وكلمة مرور من 6 أحرف على الأقل.",true);$("authSubmit").disabled=true;setAuthStatus("جارٍ الاتصال...");try{const path=state.mode==="signup"?"/auth/v1/signup":"/auth/v1/token?grant_type=password";const r=await fetch(C.supabaseUrl+path,{method:"POST",headers:{apikey:C.supabaseKey,"Content-Type":"application/json"},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok)throw Error(d.msg||d.message||d.error_description||"تعذر تسجيل الدخول");if(!d.access_token){setAuthStatus("تم إنشاء الحساب. تحقق من بريدك الإلكتروني ثم سجّل الدخول.");return}state.session=d;state.user=d.user;localStorage.setItem("emp-native-session",JSON.stringify(d));show("chat");$("account").textContent="خروج";await syncChats();if(!state.chats.length)newChat()}catch(e){setAuthStatus(e.message,true)}finally{$("authSubmit").disabled=false}}
async function regenerateLastAnswer(){
 const c=active();if(!c||state.busy)return;
 const lastAssistant=c.messages[c.messages.length-1];
 if(lastAssistant?.role!=="assistant")return setStatus("لا توجد إجابة أخيرة لإعادة توليدها.",true);
 c.messages.pop();
 const lastUser=[...c.messages].reverse().find(m=>m.role==="user");
 if(!lastUser){c.messages.push(lastAssistant);return}
 save();render();state.busy=true;state.controller=new AbortController();
 $("send").disabled=true;$("stop").classList.remove("hide");setStatus("يعيد EMP AI صياغة الإجابة...");
 try{
  const r=await fetch(C.engineUrl+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},signal:state.controller.signal,body:JSON.stringify({message:lastUser.content.replace(/\n\[مرفقات:.*\]$/,""),messages:c.messages.slice(-20),agent:c.agent||"general",provider:c.provider||"cloudflare"})});
  const d=await r.json();if(!r.ok)throw Error(d.error||"تعذرت إعادة المحاولة");
  storeMessage("assistant",d.text);setStatus("تم إنشاء إجابة بديلة • "+(d.model||"EMP AI"));await syncChats();
 }catch(e){if(e.name==="AbortError")setStatus("تم إيقاف إعادة المحاولة.");else setStatus(e.message,true)}
 finally{state.busy=false;state.controller=null;$("send").disabled=false;$("stop").classList.add("hide")}
}
async function send(){
 const text=$("prompt").value.trim();if((!text&&!state.images.length&&!state.fileText)||state.busy)return;
 if(!state.session){show("auth");return}if(!active())newChat();
 const c=active(),images=state.images.slice(),fileText=state.fileText;
 const visibleText=text||"راجع المرفقات المرسلة.";
 $("prompt").value="";localStorage.removeItem("emp-native-draft");state.busy=true;c.agent=$("agent").value;c.provider=$("provider").value;
 storeMessage("user",visibleText+(state.fileNames.length?"\n[مرفقات: "+state.fileNames.join("، ")+"]":""));
 clearAttachments();setStatus("EMP AI يحلل طلبك...");$("send").disabled=true;$("stop").classList.remove("hide");state.controller=new AbortController();
 try{
  const r=await fetch(C.engineUrl+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},signal:state.controller.signal,body:JSON.stringify({message:visibleText,messages:c.messages.slice(-20),agent:c.agent,provider:c.provider,images,fileText})});
  const d=await r.json();if(!r.ok)throw Error(d.error||"تعذر الاتصال بالمحرك");
  storeMessage("assistant",d.text);setStatus("اكتملت الإجابة • "+(d.model||"EMP AI"));
  await syncChats();
 }catch(e){if(e.name==="AbortError"){setStatus("تم إيقاف الطلب.");}else{setStatus(e.message,true);storeMessage("assistant","تعذر إكمال الطلب: "+e.message)}}
 finally{state.busy=false;state.controller=null;$("send").disabled=false;$("stop").classList.add("hide")}
}
$("theme").onclick=()=>{const t=document.documentElement.dataset.theme==="light"?"dark":"light";document.documentElement.dataset.theme=t;localStorage.setItem("emp-native-theme",t)};
document.documentElement.dataset.theme=localStorage.getItem("emp-native-theme")||"dark";
$("account").onclick=async()=>{if(state.session){try{await fetch(C.supabaseUrl+"/auth/v1/logout",{method:"POST",headers:headers()})}catch{}state.session=null;state.user=null;localStorage.removeItem("emp-native-session");$("account").textContent="دخول";show("welcome")}else{state.mode="signin";$("authTitle").textContent="تسجيل الدخول";$("authSubmit").textContent="تسجيل الدخول";show("auth")}};
$("authSubmit").onclick=auth;
$("authSwitch").onclick=()=>{state.mode=state.mode==="signin"?"signup":"signin";$("authTitle").textContent=state.mode==="signup"?"إنشاء حساب":"تسجيل الدخول";$("authSubmit").textContent=state.mode==="signup"?"إنشاء الحساب":"تسجيل الدخول";$("authSwitch").textContent=state.mode==="signup"?"لديك حساب؟ تسجيل الدخول":"إنشاء حساب جديد"};
$("send").onclick=send;
$("prompt").value=localStorage.getItem("emp-native-draft")||"";
$("prompt").addEventListener("input",()=>localStorage.setItem("emp-native-draft",$("prompt").value));
$("prompt").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});
$("stop").onclick=()=>state.controller?.abort();$("backupChats").onclick=()=>{
 const payload={format:"emp-ai-backup-v1",createdAt:new Date().toISOString(),chats:state.chats};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"});
 const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="EMP-AI-backup-"+new Date().toISOString().slice(0,10)+".json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);setStatus("تم إنشاء نسخة احتياطية من محادثاتك.");
};
$("importChats").onclick=()=>$("backupInput").click();
$("backupInput").onchange=async e=>{
 const file=e.target.files?.[0];e.target.value="";if(!file)return;
 if(file.size>10*1024*1024)return setStatus("ملف النسخة الاحتياطية أكبر من 10 ميجابايت.",true);
 try{
  const data=JSON.parse(await file.text());if(data?.format!=="emp-ai-backup-v1"||!Array.isArray(data.chats))throw Error("صيغة النسخة الاحتياطية غير صحيحة.");
  const valid=data.chats.slice(0,200).filter(x=>x&&Array.isArray(x.messages)).map(x=>({
   id:typeof x.id==="string"&&x.id.length<100?x.id:uid(),
   title:String(x.title||"محادثة مستوردة").slice(0,80),
   agent:["general","developer","researcher","tutor","writer","analyst","reasoner","educator"].includes(x.agent)?x.agent:"general",
   provider:["cloudflare","mistral","ollama"].includes(x.provider)?x.provider:"cloudflare",
   pinned:!!x.pinned,
   messages:x.messages.slice(0,500).filter(m=>m&&(m.role==="user"||m.role==="assistant")&&typeof m.content==="string").map(m=>({role:m.role,content:m.content.slice(0,20000)})),
   updatedAt:Number(x.updatedAt)||Date.now()
  }));
  const merged=new Map(state.chats.map(x=>[x.id,x]));
  for(const item of valid){const old=merged.get(item.id);if(!old||item.updatedAt>=old.updatedAt)merged.set(item.id,item)}
  state.chats=[...merged.values()].sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,200);
  if(!state.active)state.active=state.chats[0]?.id||null;
  save();render();if(state.session)await syncChats();
  setStatus("تم استيراد "+valid.length+" محادثة ودمجها مع السجل الحالي.");
 }catch(error){setStatus(error.message||"تعذر استيراد النسخة الاحتياطية.",true)}
};
$("newChat").onclick=newChat;
$("pinChat").onclick=()=>{const c=active();if(c){c.pinned=!c.pinned;save();render();setStatus(c.pinned?"تم تثبيت المحادثة أعلى القائمة.":"تم إلغاء تثبيت المحادثة.")}};
$("historySearch").addEventListener("input",render);
$("renameChat").onclick=()=>{const c=active();if(!c)return;const name=window.prompt("اسم المحادثة الجديد:",c.title||"محادثة جديدة");if(name&&name.trim()){c.title=name.trim().slice(0,80);c.updatedAt=Date.now();save();render();setStatus("تم تحديث اسم المحادثة.")}};
$("exportChat").onclick=()=>{const c=active();if(!c)return;const content=["# "+(c.title||"محادثة EMP AI"),"",...c.messages.map(m=>(m.role==="user"?"## أنت":"## EMP AI")+"\n\n"+m.content)].join("\n\n");const blob=new Blob([content],{type:"text/markdown;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=(c.title||"emp-ai-chat").replace(/[^\p{L}\p{N}-]+/gu,"-")+".md";link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);setStatus("تم تصدير المحادثة.")};
$("deleteChat").onclick=async()=>{const c=active();if(!c)return;if(!window.confirm("حذف هذه المحادثة نهائيًا؟"))return;try{if(state.session)await supa("/rest/v1/conversations?id=eq."+encodeURIComponent(c.id),{method:"DELETE",headers:{Prefer:"return=minimal"}})}catch(e){setStatus("تعذر حذف النسخة السحابية: "+e.message,true);return}state.chats=state.chats.filter(x=>x.id!==c.id);state.active=state.chats[0]?.id||null;save();if(!state.active)newChat();else{const next=active();$("agent").value=next.agent||"general";$("provider").value=next.provider||"cloudflare";render()}setStatus("تم حذف المحادثة.")};

$("agent").onchange=()=>{const c=active();if(c){c.agent=$("agent").value;save()}};
$("provider").onchange=()=>{const c=active();if(c){c.provider=$("provider").value;save()}};
$("attach").onclick=()=>$("fileInput").click();
$("audioAttach").onclick=()=>$("audioInput").click();
$("audioInput").onchange=async e=>{
 const file=e.target.files?.[0];e.target.value="";if(!file)return;
 if(file.size>3*1024*1024)return setStatus("الحد الأقصى للملف الصوتي 3 ميجابايت.",true);
 if(!file.type.startsWith("audio/")&&!/\.(mp3|wav|m4a|ogg|webm|flac|mpeg)$/i.test(file.name))return setStatus("اختر ملفًا صوتيًا بصيغة MP3 أو WAV أو M4A أو OGG.",true);
 setStatus("EMP AI يحوّل الصوت إلى نص...");
 try{
  const audio=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});
  const response=await fetch(C.engineUrl+"/api/transcribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({audio})});
  const result=await response.json();if(!response.ok)throw Error(result.error||"تعذر تفريغ التسجيل");
  $("prompt").value=($("prompt").value?$("prompt").value+"\n\n":"")+result.text;
  $("prompt").focus();setStatus("تم تحويل الصوت إلى نص. راجعه ثم أرسله.");
 }catch(error){setStatus(error.message||"تعذر تحويل الصوت إلى نص.",true)}
};
$("fileInput").onchange=async e=>{
 for(const file of Array.from(e.target.files||[])){
  if(file.size>5*1024*1024){setStatus("الحد الأقصى للمرفق 5 ميجابايت: "+file.name,true);continue}
  if(file.type.startsWith("image/")){
   if(state.images.length>=4){setStatus("يمكن إرفاق 4 صور كحد أقصى.",true);continue}
   const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});
   state.images.push(data);state.fileNames.push(file.name);
  }else if(/\.(txt|md|json|csv)$/i.test(file.name)||file.type.startsWith("text/")){
   const text=await file.text();state.fileText=(state.fileText+"\n\n--- "+file.name+" ---\n"+text).slice(0,18000);state.fileNames.push(file.name);
  }else{setStatus("الملفات المدعومة حاليًا: الصور وTXT وMD وJSON وCSV.",true)}
 }
 updateAttachmentPreview();e.target.value="";
};
document.querySelectorAll("[data-prompt]").forEach(b=>b.onclick=()=>{if(!state.session){show("auth");return}if(!active())newChat();show("chat");$("prompt").value=b.dataset.prompt;$("prompt").focus()});
try{state.chats=JSON.parse(localStorage.getItem("emp-native-chats")||"[]")}catch{state.chats=[]}
try{state.session=JSON.parse(localStorage.getItem("emp-native-session")||"null");state.user=state.session?.user||null}catch{}
if(state.session?.access_token){state.active=state.chats[0]?.id||null;show("chat");$("account").textContent="خروج";if(!state.active)newChat();else{$("agent").value=active()?.agent||"general";$("provider").value=active()?.provider||"cloudflare";render()}syncChats()}else show("welcome");
checkForAppUpdate();
window.addEventListener("emp-ai-app-resumed",checkForAppUpdate);
setInterval(checkForAppUpdate,6*60*60*1000);
})();