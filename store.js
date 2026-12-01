const KEY = "nurturland-demo-v1";
const VERSION = 2;
const empty = () => ({ version: VERSION, users: [], active: null });
let lastSaveError = "";
function announceSave(status, message = "") {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("nurturland:save", { detail: { status, message } }));
}

// Keep the original key so existing family spaces are migrated in place.
function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.users)) return empty();
    data.version = VERSION;
    data.users = data.users.filter(u => u && typeof u.id === "string").map(u => ({
      ...u, child: { interests: "", preference: "", strengths: "", favoriteSubject: "", favoriteActivity: "", language: "en", ...(u.child || {}) },
      completed: Array.isArray(u.completed) ? u.completed : [], attempts: Array.isArray(u.attempts) ? u.attempts : [],
      goals: Array.isArray(u.goals) ? u.goals.map(g => typeof g === "string" ? { text: g, done: false, history: [] } : { history: [], ...g }) : [],
      savedIdeas: Array.isArray(u.savedIdeas) ? u.savedIdeas : [], reflections: Array.isArray(u.reflections) ? u.reflections : [],
      preferences: { language: "en", ...(u.preferences || {}) }
    }));
    return data;
  } catch { return empty(); }
}
function write(data) {
  try { announceSave("saving"); data.version = VERSION; localStorage.setItem(KEY, JSON.stringify(data)); lastSaveError = ""; announceSave("saved"); return true; }
  catch (error) { lastSaveError = error?.name === "QuotaExceededError" ? "Storage is full. Please free browser storage and try again." : "Could not save in this browser. Please check storage settings and try again."; announceSave("failed", lastSaveError); return false; }
}
export const getSaveError = () => lastSaveError;
export const getSession = () => { const d = read(); return d.users.find(x => x.id === d.active) || null; };
export function register({ parent, email, passwordHash, child, age }) {
  const d = read(); email = email.trim().toLowerCase();
  if (d.users.some(u => u.email === email)) throw new Error("An account with this email already exists. Try signing in.");
  const user = { id: crypto.randomUUID(), parent, email, passwordHash, child: { name: child.trim(), age, interests: "", preference: "", strengths: "", favoriteSubject: "", favoriteActivity: "", avatar: "🌱", language: "en" }, completed: [], attempts: [], goals: [], savedIdeas: [], reflections: [], created: new Date().toISOString() };
  d.users.push(user); d.active = user.id; if (!write(d)) throw new Error(lastSaveError); return user;
}
export function login(email, password) {
  const d = read(), user = d.users.find(u => u.email === email.trim().toLowerCase() && u.passwordHash === password);
  if (!user) throw new Error("We couldn't find a matching demo account. Check your details or create an account.");
  d.active = user.id; if (!write(d)) throw new Error(lastSaveError); return user;
}
export async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}
export const logout = () => { const d = read(); d.active = null; write(d); };
export function updateUser(changes) {
  const d = read(), i = d.users.findIndex(u => u.id === d.active); if (i < 0) throw new Error("Family space is no longer active.");
  d.users[i] = { ...d.users[i], ...changes }; if (!write(d)) throw new Error(lastSaveError); return d.users[i];
}
export function recordAttempt(item) {
  const u = getSession(); if (!u) return;
  const attempt = { ...item, at: new Date().toISOString() };
  updateUser({ attempts: [...(u.attempts || []), attempt] });
  return attempt;
}
export function complete(item, kind = "activity") {
  const u = getSession(); if (!u) return;
  const previous = u.completed.find(x => x.id === item.id && x.kind === kind);
  const entry = previous ? { ...previous, ...item, at: new Date().toISOString() } : { ...item, kind, at: new Date().toISOString() };
  const completed = previous ? u.completed.map(x => x.id === item.id && x.kind === kind ? entry : x) : [...u.completed, entry];
  updateUser({ completed });
}

// Activity sessions are append-only by stable session ID; drafts and rewards
// live on the existing learner record so older family spaces migrate safely.
export function saveLearningSession(session) {
  const u = getSession(); if (!u) throw new Error("Your family space is not active.");
  const sessions = { ...(u.learningSessions || {}), [session.id]: session };
  updateUser({ learningSessions: sessions }); return session;
}
export function finishLearningSession(session, completion) {
  const u = getSession(); if (!u) throw new Error("Your family space is not active.");
  const sessions = { ...(u.learningSessions || {}) };
  if (sessions[session.id]?.status === "complete") return sessions[session.id];
  sessions[session.id] = { ...session, ...completion, status: "complete", completedAt: new Date().toISOString() };
  const records = u.learningRecords || [];
  const achievements = u.achievements || [];
  const earned = completion.achievements || [];
  const fresh = earned.filter(x => !achievements.some(a => a.id === x.id));
  const at=sessions[session.id].completedAt;
  const passportEntry={id:session.id,activityId:session.activityId,title:session.title,category:session.category,ageCategory:session.ageCategory,skill:session.skill||session.title,score:completion.score,correct:completion.correct,incorrect:completion.incorrect,stars:completion.stars,coins:completion.coins,kind:"activity-session",at};
  updateUser({ learningSessions: sessions, learningRecords: [...records, sessions[session.id]], completed: [...(u.completed||[]),passportEntry], achievements: [...achievements, ...fresh], coins: (u.coins || 0) + completion.coins });
  return sessions[session.id];
}
export function finishRevisionSession(session, result) {
  const u=getSession(); if(!u) throw new Error("Your family space is not active.");
  const sessions={...(u.learningSessions||{})}; if(sessions[session.id]?.status==="complete") return sessions[session.id];
  sessions[session.id]={...session,...result,status:"complete",completedAt:new Date().toISOString()};
  const parent=sessions[session.parentSessionId];
  if(parent){parent.revisionHistory=[...(parent.revisionHistory||[]),{sessionId:session.id,score:result.score,correct:result.correct,total:result.total,completedAt:new Date().toISOString()}];sessions[parent.id]=parent;}
  const bonus=parent&&!parent.revisionRewarded&&result.correct>0?1:0;
  if(bonus&&parent)parent.revisionRewarded=true;
  updateUser({learningSessions:sessions,coins:(u.coins||0)+bonus}); return sessions[session.id];
}
