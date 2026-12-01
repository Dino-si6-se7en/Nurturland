export const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const initials = name => (name || "N").split(/\s+/).map(s => s[0]).join("").slice(0, 2).toUpperCase();
export const dateLabel = value => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
