// ====== EDIT THIS: sample drives and their rules ======
const BATCH = 2027;
const DRIVES = [
  { name: "Product company (sample)",        role: "Software Engineer",        cgpa: 7.5, backlogs: 0, branches: ["CSE", "IT", "ENTC"] },
  { name: "IT services firm (sample)",       role: "System Engineer",          cgpa: 6.0, backlogs: 1, branches: ["CSE", "IT", "ENTC", "Electrical", "Mechanical", "Civil"] },
  { name: "Core engineering firm (sample)",  role: "Graduate Engineer Trainee", cgpa: 6.5, backlogs: 0, branches: ["Mechanical", "Civil", "Electrical", "ENTC"] },
  { name: "Early-stage startup (sample)",    role: "Frontend Developer",       cgpa: 6.5, backlogs: 1, branches: ["CSE", "IT"] },
  { name: "Analytics company (sample)",      role: "Data Analyst",             cgpa: 7.0, backlogs: 0, branches: ["CSE", "IT", "ENTC", "Electrical"] }
];
const RESUME_ITEMS = [
  "One page, saved as a PDF",
  "Name, email, phone, LinkedIn and GitHub at the top",
  "Every project links to its code",
  "Skills listed are ones I can answer questions on",
  "Education with CGPA and graduation year",
  "Read aloud once to catch spelling mistakes",
  "File named Firstname_Lastname_Resume.pdf"
];
// ======================================================

const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();

/* ---------- Menu and theme ---------- */
const menuBtn = $("menuBtn"), nav = $("nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.tagName === "A") setMenu(false); });

const themeBtn = $("themeBtn");
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  try { localStorage.setItem("ghTheme", theme); } catch (e) {}
}
applyTheme(document.documentElement.dataset.theme || "dark");
themeBtn.addEventListener("click", () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

/* ---------- Eligibility checker ---------- */
const branchEl = $("branch"), cgpaEl = $("cgpa"), backEl = $("backlogs"), gradEl = $("gradYear");

function check(drive, me) {
  const why = [];
  if (me.year !== BATCH) why.push(`This drive is open to the ${BATCH} batch only.`);
  if (!drive.branches.includes(me.branch)) why.push(`Open to ${drive.branches.join(", ")} only.`);
  if (me.cgpa < drive.cgpa) why.push(`Needs ${drive.cgpa.toFixed(1)} CGPA. You have ${me.cgpa.toFixed(1)}, so you are ${(drive.cgpa - me.cgpa).toFixed(1)} short.`);
  if (me.backlogs > drive.backlogs) why.push(drive.backlogs === 0 ? "No active backlogs allowed." : `At most ${drive.backlogs} active backlog allowed.`);
  return why;
}

function renderChecker() {
  const me = {
    branch: branchEl.value,
    cgpa: Math.round(parseFloat(cgpaEl.value) * 10) / 10,
    backlogs: Math.max(0, Math.min(9, parseInt(backEl.value, 10) || 0)),
    year: parseInt(gradEl.value, 10)
  };
  $("cgpaOut").textContent = me.cgpa.toFixed(1);

  const rows = DRIVES.map((d) => ({ d, why: check(d, me) })).sort((a, b) => a.why.length - b.why.length);
  const yes = rows.filter((r) => !r.why.length).length;

  $("summary").textContent = yes === 0 ? "No drives match yet." : `You can sit for ${yes} of ${DRIVES.length} drives.`;

  // Drives blocked only by CGPA: how many points would unlock the next one?
  const gaps = rows.filter((r) => r.why.length === 1 && me.cgpa < r.d.cgpa && r.d.branches.includes(me.branch) && me.year === BATCH && me.backlogs <= r.d.backlogs)
                   .map((r) => r.d.cgpa - me.cgpa);
  $("unlock").textContent = gaps.length ? `Raising your CGPA by ${Math.min(...gaps).toFixed(1)} unlocks another drive.` : "";

  $("driveList").replaceChildren(...rows.map(({ d, why }) => {
    const li = document.createElement("li");
    li.className = "drive " + (why.length ? "no" : "yes");
    const h = Object.assign(document.createElement("h3"), { textContent: d.name });
    const st = Object.assign(document.createElement("span"), { className: "status", textContent: why.length ? "Not yet" : "Eligible" });
    const role = Object.assign(document.createElement("p"), { className: "role", textContent: d.role });
    const left = document.createElement("div");
    left.append(h, role);
    li.append(left, st);
    if (why.length) {
      const ul = document.createElement("ul");
      ul.className = "why";
      why.forEach((w) => ul.appendChild(Object.assign(document.createElement("li"), { textContent: w })));
      li.appendChild(ul);
    }
    return li;
  }));
}
[branchEl, cgpaEl, backEl, gradEl].forEach((el) => el.addEventListener("input", renderChecker));
$("blMinus").addEventListener("click", () => { backEl.value = Math.max(0, (parseInt(backEl.value, 10) || 0) - 1); renderChecker(); });
$("blPlus").addEventListener("click", () => { backEl.value = Math.min(9, (parseInt(backEl.value, 10) || 0) + 1); renderChecker(); });
$("checkForm").addEventListener("submit", (e) => e.preventDefault());
renderChecker();

/* ---------- Resume checklist (saved on this device) ---------- */
let done = [];
try { done = JSON.parse(localStorage.getItem("pdResume")) || []; } catch (e) {}

function renderResume() {
  $("resumeBar").style.width = (done.length / RESUME_ITEMS.length) * 100 + "%";
  $("resumeCount").textContent = done.length === RESUME_ITEMS.length
    ? "All done. Your resume is ready to upload."
    : `${done.length} of ${RESUME_ITEMS.length} done`;
}
$("checklist").replaceChildren(...RESUME_ITEMS.map((text, i) => {
  const li = document.createElement("li");
  const label = document.createElement("label");
  const box = Object.assign(document.createElement("input"), { type: "checkbox", checked: done.includes(i) });
  box.addEventListener("change", () => {
    done = box.checked ? [...done, i] : done.filter((n) => n !== i);
    try { localStorage.setItem("pdResume", JSON.stringify(done)); } catch (e) {}
    renderResume();
  });
  label.append(box, Object.assign(document.createElement("span"), { textContent: text }));
  li.appendChild(label);
  return li;
}));
renderResume();
