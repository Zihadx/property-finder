import { buildSeedCrm } from "../data/seed-crm";
import { properties } from "../data/properties";
import * as A from "../lib/crm/analytics";
import { matchAll } from "../lib/crm/matching";
import { investmentSnapshot } from "../lib/crm/investment";
import { listingCompleteness } from "../lib/crm/trust";
import { formatDuration } from "../lib/crm/time";

let failures = 0;
const ok = (c: boolean, m: string) => { console.log(`${c ? "PASS" : "FAIL"}  ${m}`); if (!c) failures++; };

const now = Date.now();
const { leads, viewings } = buildSeedCrm(now);
const d = { leads, viewings, properties, now };

ok(leads.length >= 50, `seed leads: ${leads.length}`);
ok(new Set(leads.map((l) => l.id)).size === leads.length, "lead ids unique");
ok(leads.every((l) => properties.some((p) => p.id === l.propertyId) || !l.propertyId), "every lead references a real property");
ok(leads.every((l) => new Date(l.createdAt).getTime() <= now), "no lead is created in the future");
ok(leads.every((l) => !l.firstResponseAt || new Date(l.firstResponseAt) >= new Date(l.createdAt)), "responses never precede creation");
const slots = viewings.filter(v=>v.status!=="Cancelled").map((v) => `${v.agentId}|${v.scheduledAt}`);
ok(new Set(slots).size === slots.length, `no double-booked advisor slots (${viewings.length} viewings)`);
ok(viewings.every((v) => properties.some((p) => p.id === v.propertyId)), "viewings reference real properties");
const upcoming = viewings.filter((v) => new Date(v.scheduledAt).getTime() > now);
ok(upcoming.length >= 3, `upcoming viewings: ${upcoming.length}`);

const o = A.overview(d);
console.log("overview", { ...o, medianResponse: o.medianResponseMs ? formatDuration(o.medianResponseMs) : null });
ok(o.newLeads7d > 0, "leads in last 7 days");
ok(Math.abs(o.leadsChangePct) < 150, `week-over-week change is plausible: ${o.leadsChangePct}%`);
ok(o.breachedCount >= 3 && o.breachedCount <= 14, `SLA breaches visible but plausible: ${o.breachedCount}`);
const f = A.funnel(d);
console.log("funnel", f.map((s) => `${s.stage}:${s.value}(${s.ofPreviousPct}%)`).join("  "));
ok(f.every((s, i) => i === 0 || s.value <= f[i - 1].value), "funnel is monotonically non-increasing (no fabricated scaling)");
console.log("source", A.sourceQuality(d).map((s) => `${s.source}:${s.leads}`).join(" "));
console.log("trend sum", A.dailyTrend(d, 30).reduce((s, x) => s + x.leads, 0), "of", leads.length);
console.log("attention", A.attentionQueue(d).length, "findings", A.inventoryFindings(d).map((x) => x.kind).join(","));
console.log("area demand", A.areaDemand(d).slice(0, 3));

const brief = { purpose: "Sale" as const, intent: "Personal use" as const, categories: ["residential" as const], areas: ["gulshan", "banani"], budgetMin: 15_000_000, budgetMax: 30_000_000, bedrooms: 3, timeline: "1–3 months" as const, financing: "Bank loan" as const };
const m = matchAll(properties, brief);
console.log("matches", m.slice(0, 3).map((x) => `${x.property.title} ${x.score}`));
ok(m.length > 0 && m[0].score >= m[m.length - 1].score, "matches ranked");
ok(m.every((x) => x.property.purpose === "Sale" && x.property.status === "Available"), "gates respected");
const inv = properties.map((p) => investmentSnapshot(p, properties)).filter(Boolean);
console.log("investment snapshots", inv.length, inv[0] && inv[0].grossYieldPct.toFixed(2) + "%");
console.log("completeness", properties.slice(0, 4).map((p) => listingCompleteness(p).score));
console.log(failures ? `\n${failures} FAILED` : "\nall passed");
process.exit(failures ? 1 : 0);
