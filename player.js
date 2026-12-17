"use strict";
const $ = id => document.getElementById(id);
const duration = 30;
const shots = project.shots;
const pad = n => String(n).padStart(2,"0");
const stamp = t => "00:" + t.toFixed(2).padStart(5,"0");
const end = i => shots[i+1]?.start ?? duration;
const indexAt = t => shots.findLastIndex(s => s.start <= t);
if (shots.length < 6 || shots.length > 10 || shots[0].start !== 0 ||
    shots.some((s,i) => !Number.isFinite(s.start) || s.start >= end(i))) {
  throw Error("Supply 6–10 increasing shot starts from zero to under 30 seconds.");
}

const paths = {
  play:"M6 4L19 12 6 20Z", pause:"M6 4H10V20H6Z M14 4H18V20H14Z",
  restart:"M3 10A9 9 0 1 1 5 18 M3 4V10H9",
  prev:"M15 6L9 12 15 18", next:"M9 6L15 12 9 18",
  expand:"M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15",
  sound:"M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19",
  muted:"M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M16 15L22 9",
  description:"M3 4H21V20H3Z M7 9H17 M7 14H14",
  camera:"M2 6H15V18H2Z M15 10L22 6V18L15 14",
  dialogue:"M3 4H21V17H10L5 21V17H3Z",
  voiceover:"M3 10V14 M7 6V18 M12 2V22 M17 6V18 M21 10V14"
};
function icon(key) {
  const fill = ["play","pause"].includes(key) ? "currentColor" : "none";
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`;
}
function control(id,key,label) {
  const el = $(id);
  el.innerHTML = icon(key);
  el.title = label || el.getAttribute("aria-label");
  el.setAttribute("aria-label",el.title);
}
document.querySelectorAll("button").forEach(b => control(b.id,b.id));
function fields(container,data,labels) {
  $(container).replaceChildren();
  for (const [key,label] of Object.entries(labels)) {
    const div = document.createElement("div");
    div.className = "field";
    div.innerHTML = `<b>${icon(paths[key] ? key : "description")}${label}</b><p></p>`;
    const p = div.querySelector("p");
    p.textContent = data[key] || "Awaiting content";
    if (!data[key]) p.className = "blank";
    $(container).append(div);
  }
}
fields("brief",project,{concept:"Commercial concept",audience:"Target audience"});
fields("team",project,{director:"Creative Director",credits:"Production credits",tools:"AI tools"});
document.querySelector("[data-director]").textContent = project.director;
$("count").textContent = pad(shots.length);
$("thumbs").style.setProperty("--n",shots.length);

let current = -1, time = 0, playing = false, origin, request, muted = false;
const tracks = project.audio.map(url => new Audio(url));
const videos = shots.map(s => {
  if (!s.video) return null;
  const v = document.createElement("video");
  v.playsInline = true;
  v.preload = "metadata";
  v.src = s.video;
  return v;
});
$("sound").disabled = !tracks.length && !videos.some(Boolean);
if ($("sound").disabled) $("sound").title = "No audio or video supplied";

function still(s) {
  const img = new Image();
  img.alt = s.alt;
  img.onerror = () => img.remove();
  img.src = s.image;
  return img;
}
// Load the clean frames ahead of their cuts and reuse them during seeks.
const frames = shots.map(s => s.image ? still(s) : null);
const thumbs = shots.map((s,i) => {
  const button = document.createElement("button");
  button.textContent = pad(i+1);
  button.title = "Shot " + pad(i+1) + " · " + stamp(s.start);
  button.setAttribute("aria-label",button.title);
  if (s.sheet || s.image) button.append(still({image:s.sheet || s.image, alt:""}));
  button.onclick = () => review(i);
  $("thumbs").append(button);
  return button;
});
// Manual sheet review is independent of the timed media layer.
function review(i) {
  if (playing) return seek(shots[i].start);
  seek(shots[i].start);
  const sheet = $("sheet");
  if (!shots[i].sheet) return;
  sheet.alt = "AUREON Global storyboard SB-" + pad(i+1);
  sheet.src = shots[i].sheet;
  sheet.hidden = false;
}
function selectShot(i) {
  videos[current]?.pause();
  current = i;
  const s = shots[i], number = pad(i+1);
  $("frame").textContent = number;
  $("shot").textContent = "Shot " + number;
  $("interval").textContent = stamp(s.start)+" – "+stamp(end(i));
  $("position").textContent = number+" / "+pad(shots.length);
  $("prev").disabled = !i;
  $("next").disabled = i === shots.length-1;
  $("media").replaceChildren();
  if (videos[i]) $("media").append(videos[i]);
  else if (frames[i]) $("media").append(frames[i]);
  renderDetails(s, end(i) - s.start);
  thumbs.forEach((b,j) => i===j ? b.setAttribute("aria-current","true") : b.removeAttribute("aria-current"));
}
function renderDetails(shot, seconds) {
  const script = shot.screenplay;
  const data = {duration: seconds + " s", title: shot.storyboardTitle};
  if (!script) {
    data.source = "Master Shooting Screenplay Draft 02 required";
    fields("notes",data,{title:"Storyboard title · Rev 01",duration:"Shot duration",source:"Screenplay"});
  } else {
    // Explicit null indicates confirmed absence. Missing fields remain unconfirmed.
    for (const key of ["dialogue","voiceover"]) {
      data[key] = script[key] === null ? "None" : script[key];
    }
    fields("notes",{...script,...data,title:script.title},{
      title:"Shot title",duration:"Shot duration",description:"Shot description and character action",
      camera:"Camera angle and shot size",movement:"Camera movement",lens:"Lens focal length",
      dialogue:"Dialogue",conversation:"On-screen conversation",voiceover:"Voiceover",
      effects:"Sound effects",music:"Background music direction",text:"On-screen text",
      mood:"Mood and emotional intention"
    });
  }
  $("notes").scrollTop = 0;
}
function sync(force) {
  const video = videos[current];
  for (const m of [...tracks,video].filter(Boolean)) {
    const target = time - (m === video ? shots[current].start : 0);
    m.muted = muted;
    if (force || (!m.seeking && Math.abs(m.currentTime-target) > .12)) m.currentTime = target;
    if (!playing) m.pause();
    else if (m.paused && !(target >= m.duration) && !m.error && !m.dataset.blocked) {
      m.play().catch(e => {
        if (e.name !== "AbortError") {
          m.dataset.blocked = "true";
          console.warn("Playback unavailable",e);
        }
      });
    }
  }
}
function render(force=false) {
  const i = indexAt(time), changed = current !== i;
  if (changed) selectShot(i);
  $("now").textContent = stamp(time);
  $("seek").value = time;
  $("seek").style.setProperty("--p",time/duration*100+"%");
  thumbs.forEach((b,j) => {
    const progress = (time-shots[j].start)/(end(j)-shots[j].start);
    b.style.setProperty("--progress",Math.min(1,Math.max(0,progress))*100+"%");
  });
  sync(force || changed);
}
// Derive each frame from elapsed time to avoid accumulating timer drift.
function tick() {
  time = Math.min(duration,(performance.now()-origin)/1000);
  if (time >= duration) return pause();
  render();
  request = requestAnimationFrame(tick);
}
function pause() {
  playing = false;
  cancelAnimationFrame(request);
  control("play","play","Play");
  render(true);
}
function seek(t) {
  $("sheet").hidden = true;
  time = t;
  origin = performance.now()-time*1000;
  if (time === duration) return pause();
  render(true);
}
function start(t) {
  cancelAnimationFrame(request);
  playing = true;
  control("play","pause","Pause");
  seek(t);
  request = requestAnimationFrame(tick);
}
$("play").onclick = () => playing ? pause() : start(time===duration ? 0 : time);
$("restart").onclick = () => start(0);
$("seek").oninput = e => seek(e.target.valueAsNumber);
$("prev").onclick = () => review(current-1);
$("next").onclick = () => review(current+1);
$("sound").onclick = () => {
  muted = !muted;
  control("sound",muted?"muted":"sound",muted?"Unmute":"Mute");
  sync(false);
};
$("expand").hidden = !document.fullscreenEnabled;
$("expand").onclick = () => document.fullscreenElement ? document.exitFullscreen() : $("player").requestFullscreen();
function route() {
  const page = ["overview","production"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "storyboard";
  if (page !== "storyboard") pause();
  document.querySelectorAll("section").forEach(el => el.hidden = el.id !== page);
  document.querySelectorAll("nav a").forEach(a => a.hash === "#"+page ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current"));
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);
seek(0);
route();
