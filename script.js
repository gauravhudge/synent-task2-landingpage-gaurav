const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

$("year").textContent = new Date().getFullYear();

/* ---------- Header border on scroll ---------- */
const header = $("header");
window.addEventListener("scroll", () => header.classList.toggle("scrolled", window.scrollY > 10), { passive: true });

/* ---------- Mobile menu ---------- */
const menuBtn = $("menuBtn");
const nav = $("nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.tagName === "A") setMenu(false); });

/* ---------- Dark / light theme (saved in localStorage) ---------- */
const themeBtn = $("themeBtn");
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  try { localStorage.setItem("focuslyTheme", theme); } catch (e) {}
}
applyTheme(document.documentElement.dataset.theme || "light");
themeBtn.addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

/* ---------- Feature explorer (auto-plays until the visitor takes over) ---------- */
const explorer = $("explorer");
const exTabs = [...explorer.querySelectorAll(".ex-tab")];
const panels = [...explorer.querySelectorAll(".panel")];
let current = 0, autoTimer = null, userTookOver = false;

function selectFeature(i) {
  current = i;
  exTabs.forEach((t, k) => t.setAttribute("aria-selected", k === i));
  panels.forEach((p, k) => p.classList.toggle("active", k === i));
}
function stopAuto() { clearInterval(autoTimer); autoTimer = null; }
function startAuto() {
  if (reduceMotion || userTookOver || autoTimer) return;
  autoTimer = setInterval(() => selectFeature((current + 1) % exTabs.length), 4500);
}
exTabs.forEach((t, i) => t.addEventListener("click", () => { userTookOver = true; stopAuto(); selectFeature(i); }));
explorer.addEventListener("mouseenter", () => { userTookOver = true; stopAuto(); });
if ("IntersectionObserver" in window) {
  new IntersectionObserver((entries) => (entries[0].isIntersecting ? startAuto() : stopAuto()), { threshold: 0.4 }).observe(explorer);
}

/* ---------- Focus timer ---------- */
const GOAL = 4;
const CIRC = 2 * Math.PI * 90;
const bar = $("bar");
const timeEl = $("time");
const startBtn = $("startBtn");
const msg = $("msg");
const modeBtns = document.querySelectorAll(".modes button");
const focusBtn = document.querySelector('[data-mode="focus"]');
const dots = [...document.querySelectorAll("#dots i")];
const originalTitle = document.title;

let focusMin = 25, total = 1500, remaining = 1500, running = false, interval = null, mode = "focus";

// Sessions finished today are saved on this device only
const today = new Date().toDateString();
function loadSessions() {
  try {
    const saved = JSON.parse(localStorage.getItem("focuslySessions"));
    return saved && saved.date === today ? saved.count : 0;
  } catch (e) { return 0; }
}
let sessions = loadSessions();

function renderGoal() {
  $("sessions").textContent = Math.min(sessions, GOAL);
  dots.forEach((d, i) => d.classList.toggle("on", i < sessions));
}
renderGoal();

function format(s) {
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
function render() {
  timeEl.textContent = format(remaining);
  bar.style.strokeDashoffset = CIRC * (1 - remaining / total);
  document.title = running ? `${format(remaining)} | Focusly` : originalTitle;
}
function stop() {
  clearInterval(interval);
  running = false;
  startBtn.textContent = "Start";
}
function reset() {
  stop();
  remaining = total;
  msg.textContent = "";
  render();
}

// Short two-note chime made with the Web Audio API (no audio file needed)
function chime() {
  if (!$("sound").checked) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.connect(gain); gain.connect(ctx.destination);
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.start(t); osc.stop(t + 0.4);
    });
  } catch (e) {}
}

function finish() {
  stop();
  remaining = 0;
  render();
  document.title = originalTitle;
  chime();
  if (mode === "focus" || mode === "demo") {
    sessions++;
    renderGoal();
    try { localStorage.setItem("focuslySessions", JSON.stringify({ date: today, count: sessions })); } catch (e) {}
    msg.textContent = sessions === GOAL ? "Daily goal reached. Great work!" : "Session complete. Take a short break.";
  } else {
    msg.textContent = "Break over. Ready for the next session?";
  }
}

startBtn.addEventListener("click", () => {
  if (running) { stop(); render(); return; }
  if (remaining === 0) remaining = total;
  msg.textContent = "";
  running = true;
  startBtn.textContent = "Pause";
  interval = setInterval(() => {
    remaining--;
    render();
    if (remaining <= 0) finish();
  }, 1000);
  render();
});
$("resetBtn").addEventListener("click", reset);

modeBtns.forEach((btn) => btn.addEventListener("click", () => {
  modeBtns.forEach((b) => b.setAttribute("aria-pressed", b === btn));
  mode = btn.dataset.mode;
  total = Number(btn.dataset.secs);
  reset();
}));

// Change the focus session length (5 to 60 minutes)
function setFocusLength(min) {
  focusMin = Math.min(60, Math.max(5, min));
  focusBtn.dataset.secs = focusMin * 60;
  focusBtn.textContent = `Focus ${focusMin}`;
  $("focusLen").textContent = `${focusMin} min`;
  if (mode === "focus") { total = focusMin * 60; reset(); }
}
$("minus").addEventListener("click", () => setFocusLength(focusMin - 5));
$("plus").addEventListener("click", () => setFocusLength(focusMin + 5));

render();

/* ---------- Early access form ---------- */
const form = $("signupForm");
const emailInput = $("email");
const note = $("formNote");
const joinBtn = $("joinBtn");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  emailInput.classList.toggle("invalid", !ok);
  note.classList.remove("ok");
  if (!ok) {
    note.textContent = "Please enter a valid email address.";
    return;
  }
  void note.offsetWidth;
  note.textContent = `Thanks! We'll write to ${email} when Focusly opens.`;
  note.classList.add("ok");
  joinBtn.textContent = "You're on the list";
  joinBtn.disabled = true;
  form.reset();
  setTimeout(() => { joinBtn.textContent = "Join the list"; joinBtn.disabled = false; }, 4000);
});
