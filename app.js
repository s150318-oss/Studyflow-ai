const API_URL = "https://molec.s150318.workers.dev/";
const $ = (id) => document.getElementById(id);
let selectedFile = null;
let studyText = "";
let currentResult = "";
let currentTool = "summary";
const resultCache = {};
let chatHistory = [];
const fileInput = $("fileInput"), sourceText = $("sourceText"), generateBtn = $("generateBtn");

function updateReady(){
  const hasSource = Boolean(selectedFile || sourceText.value.trim());
  generateBtn.disabled = !hasSource || API_URL.includes("PASTE_YOUR");
  if (API_URL.includes("PASTE_YOUR")) $("status").textContent = "Setup needed: add your Cloudflare Worker URL in app.js first.";
}
sourceText.addEventListener("input",()=>{ $("sourceCount").textContent = `${sourceText.value.length.toLocaleString()} characters`; updateReady(); });
fileInput.addEventListener("change",()=>{
  const file = fileInput.files[0];
  if(!file) return;
  if(file.type !== "application/pdf"){ $("status").textContent="Please choose a PDF file."; return; }
  if(file.size > 500*1024*1024){ $("status").textContent="This starter version supports PDFs up to 15 MB."; fileInput.value=""; return; }
  selectedFile=file; $("fileName").textContent=file.name; updateReady();
});
const dropzone=$("dropzone");
["dragenter","dragover"].forEach(e=>dropzone.addEventListener(e,ev=>{ev.preventDefault();dropzone.classList.add("dragover")}));
["dragleave","drop"].forEach(e=>dropzone.addEventListener(e,ev=>{ev.preventDefault();dropzone.classList.remove("dragover")}));
dropzone.addEventListener("drop",ev=>{const f=ev.dataTransfer.files[0];if(f){fileInput.files=ev.dataTransfer.files;fileInput.dispatchEvent(new Event("change"));}});

document.querySelectorAll(".tool-card").forEach(btn=>btn.addEventListener("click",()=>{const tool=btn.dataset.tool;selectTool(tool);if(tool!=="summary"&&tool!=="chat"&&!resultCache[tool])runTool(tool);}));
document.querySelectorAll(".result-tab").forEach(btn=>btn.addEventListener("click",()=>showResult(btn.dataset.result)));
function selectTool(tool){currentTool=tool;document.querySelectorAll(".tool-card").forEach(b=>b.classList.toggle("selected",b.dataset.tool===tool));if($("resultsSection").hidden)return;showResult(tool);}
function showResult(tool){currentTool=tool;currentResult=resultCache[tool]||"";document.querySelectorAll(".result-tab").forEach(b=>b.classList.toggle("active",b.dataset.result===tool));$("resultTitle").textContent=({summary:"Your smart summary",quiz:"Practice quiz",flashcards:"Your flashcards",chat:"Ask your material"})[tool];const out=$("resultContent");out.innerHTML="";
  if(tool==="chat"){
    out.innerHTML=`<div id="chatMessages">${chatHistory.map(m=>`<div class="answer-card"><strong>${m.role==='user'?'You':'StudyFlow AI'}</strong><div>${escapeHtml(m.text)}</div></div>`).join("")}</div><div class="chat-row"><input id="chatInput" placeholder="Ask a question about your material..."/><button id="sendChat">Send</button></div>`;
    $("sendChat").addEventListener("click",sendChat);$("chatInput").addEventListener("keydown",e=>{if(e.key==="Enter")sendChat()});
  } else if(tool==="flashcards" && currentResult){renderFlashcards(out,currentResult)}
  else if(tool==="quiz" && currentResult){out.textContent=currentResult}
  else if(currentResult){out.textContent=currentResult}
  else {out.innerHTML='<div class="empty">Upload your study material and generate your study pack to see this section.</div>';}
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function readFileBase64(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(",")[1]);r.onerror=reject;r.readAsDataURL(file);});}
async function callAI(payload){if(API_URL.includes("PASTE_YOUR"))throw new Error("Add your Cloudflare Worker URL in app.js before using AI.");const res=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const data=await res.json();if(!res.ok)throw new Error(data.error||"The AI request failed.");return data.text;}

generateBtn.addEventListener("click",async()=>{
  generateBtn.disabled=true;$("status").textContent="Preparing your study material...";
  try{
    const payload={action:"summary",text:sourceText.value.trim()};
    if(selectedFile){payload.pdfBase64=await readFileBase64(selectedFile);payload.mimeType="application/pdf";}
    const text=await callAI(payload);studyText=text;currentResult=text;resultCache.summary=text;chatHistory=[];
    $("resultsSection").hidden=false;$("status").textContent="Your summary is ready. Choose a study tool below.";showResult("summary");$("resultsSection").scrollIntoView({behavior:"smooth",block:"start"});
  }catch(e){$("status").textContent=e.message;}finally{generateBtn.disabled=false;updateReady();}
});

async function runTool(tool){if(!studyText){$("status").textContent="Generate a summary first.";return;}showResult(tool);const out=$("resultContent");out.innerHTML='<div class="loading">✦ Working on it...</div>';
  try{const text=await callAI({action:tool,studyText});resultCache[tool]=text;currentResult=text;if(tool==="flashcards")renderFlashcards(out,text);else out.textContent=text;}catch(e){out.textContent=e.message;}}
async function sendChat(){const input=$("chatInput");const question=input.value.trim();if(!question)return;chatHistory.push({role:"user",text:question});showResult("chat");const msg=$("chatMessages");msg.insertAdjacentHTML("beforeend",'<div class="answer-card loading">StudyFlow AI is thinking...</div>');input.disabled=true;
 try{const answer=await callAI({action:"chat",studyText,question,history:chatHistory.slice(-8)});chatHistory.push({role:"assistant",text:answer});showResult("chat");}catch(e){chatHistory.push({role:"assistant",text:e.message});showResult("chat");}}
function renderFlashcards(container,text){let cards;try{const match=text.match(/\[[\s\S]*\]/);cards=JSON.parse(match?match[0]:text);}catch{container.textContent=text;return;}container.innerHTML=cards.map((c,i)=>`<div class="flashcard" tabindex="0"><small>FLASHCARD ${i+1} · TAP TO REVEAL</small><strong>${escapeHtml(c.front||c.question||"Question")}</strong><div class="back">${escapeHtml(c.back||c.answer||"")}</div></div>`).join("");container.querySelectorAll(".flashcard").forEach(c=>{c.addEventListener("click",()=>c.classList.toggle("revealed"));c.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" ")c.classList.toggle("revealed")})});}
// Result tabs generate each study tool on first use.
document.querySelectorAll(".result-tab").forEach(btn=>btn.addEventListener("click",()=>{const t=btn.dataset.result;if(t!=="summary"&&t!=="chat"&&!resultCache[t])runTool(t);else showResult(t);}));
$("downloadBtn").addEventListener("click",()=>{const text=resultCache[currentTool]||studyText;if(!text){return;}const w=window.open("","_blank");if(!w){alert("Please allow pop-ups to export your study notes.");return;}w.document.write(`<!doctype html><html><head><title>StudyFlow AI notes</title><style>body{font:15px Arial,sans-serif;line-height:1.65;max-width:850px;margin:45px auto;padding:0 24px;color:#202334}pre{white-space:pre-wrap;font:inherit}h1{font-size:25px}</style></head><body><h1>StudyFlow AI — Study notes</h1><pre>${escapeHtml(text)}</pre><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();});
updateReady();
