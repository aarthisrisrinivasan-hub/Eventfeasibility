import { useState, useCallback } from "react";

// ============================================================
// T.A.R.A. — Your Field Marketing Assistant
// Clean build. Three tools. No nonsense.
// ============================================================

const FONT = "'EB Garamond', 'Georgia', serif";
const FONT_UI = "'Open Sans', 'Helvetica Neue', sans-serif";

const dark = {
  bg: "#0e0e0e", card: "#1a1a1a", sidebar: "#111111",
  text: "#f0f0f0", textSec: "#c8c8c8", textMuted: "#777777",
  border: "#2a2a2a", input: "#1a1a1a",
  yellow: "#f5c542", yellowLight: "rgba(245,197,66,0.12)", yellowText: "#f5c542",
  orange: "#e88a3a",
  green: "#4caf50", red: "#e05555",
};

const light = {
  bg: "#fafaf8", card: "#ffffff", sidebar: "#111111",
  text: "#111111", textSec: "#444444", textMuted: "#888888",
  border: "#e2e0dc", input: "#ffffff",
  yellow: "#d4a017", yellowLight: "rgba(212,160,23,0.08)", yellowText: "#9e7800",
  orange: "#c77520",
  green: "#2e7d32", red: "#c62828",
};

const TABS = [
  { id: "venue", label: "Venue Finder", desc: "Private dining intelligence for executive events" },
  { id: "feasibility", label: "Event Feasibility", desc: "Should you do this event? TARA will ask the hard questions." },
  { id: "budget", label: "Budget Builder", desc: "Line-item event cost planner" },
  { id: "roi", label: "Event ROI", desc: "Post-event return calculator" },
];

// ============================================================
// VENUE FINDER
// ============================================================
function VenueFinder({ onApiCall, t }) {
  const [city, setCity] = useState("");
  const [groupSize, setGroupSize] = useState("15");
  const [vibe, setVibe] = useState("upscale");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    if (!city.trim()) return;
    setLoading(true);
    try {
      const r = await onApiCall(`You are TARA, a field marketing assistant who has helped plan 100+ executive dinners. You are direct, specific, and never fabricate data.

CONTEXT: The user needs restaurant venues in ${city} for a private dinner of ${groupSize} people. Desired vibe: ${vibe}.

For each of 5 venues, provide:
- name: Full restaurant name
- why: One specific line on why it works for B2B executive dinners (not generic)
- rooms: Array of private/semi-private rooms that fit ${groupSize}. Each with room_name, capacity, seating_style (round table, long table, lounge, etc)
- min_fb_spend: Minimum F&B spend if publicly known. Otherwise say "Call to confirm"
- hourly_rental: Room rental fee if known. Otherwise "Typically waived with F&B minimum" or "Call to confirm"
- per_person: Realistic per-person estimate including drinks
- capacity: Private dining max
- tip: One specific, actionable booking tip

CRITICAL: Never fabricate pricing. "Call to confirm" is always better than a guess.

Return ONLY a JSON array. No markdown fences, no preamble.`);
      setResults(r);
    } catch (e) { setResults({ error: e.message }); }
    setLoading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <Field label="City" t={t}>
        <Input t={t} placeholder="San Francisco, New York, London..." value={city} onChange={(e) => setCity(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run()} />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        <Field label="Number of guests" t={t}>
          <Chips t={t} options={["10", "15", "20", "30", "50"]} selected={groupSize} onSelect={setGroupSize} />
        </Field>
        <Field label="Ambiance" t={t}>
          <Chips t={t} options={["upscale", "trendy", "casual-cool", "rooftop", "steakhouse"]} selected={vibe} onSelect={setVibe} />
        </Field>
      </div>
      <PrimaryBtn t={t} onClick={run} disabled={loading || !city.trim()} label={loading ? "Searching..." : "Find Venues"} />
      {results && <Results data={results} t={t} />}
    </div>
  );
}

// ============================================================
// EVENT FEASIBILITY — TARA asks the hard questions
// ============================================================
function EventFeasibility({ onApiCall, t }) {
  const [f, sF] = useState({
    name: "", format: "dinner", city: "", budget: "", audience: "15",
    leadsInPipeline: "", leadsInCity: "", salesCommitment: "medium",
    icpMatch: "strong", goal: "pipeline generation", topic: "",
    competitorEvents: "", existingRelationships: "",
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [score, setScore] = useState(null);
  const u = (k, v) => sF((p) => ({ ...p, [k]: v }));

  const calcScore = () => {
    let s = 0;
    const b = parseFloat(f.budget) || 0;
    const as = parseInt(f.audience) || 15;
    const lip = parseInt(f.leadsInPipeline) || 0;
    const lic = parseInt(f.leadsInCity) || 0;

    // Budget efficiency (max 20)
    const cph = b / as;
    s += cph < 200 ? 18 : cph < 400 ? 15 : cph < 600 ? 10 : cph < 1000 ? 5 : 2;

    // Pipeline density (max 20)
    s += lip > 50 ? 20 : lip > 30 ? 16 : lip > 15 ? 12 : lip > 5 ? 8 : 3;

    // City lead density (max 20)
    const cr = lic / Math.max(as, 1);
    s += cr >= 5 ? 20 : cr >= 3 ? 16 : cr >= 2 ? 12 : cr >= 1 ? 8 : 3;

    // Sales commitment (max 15)
    s += f.salesCommitment === "high" ? 15 : f.salesCommitment === "medium" ? 10 : 4;

    // ICP match (max 15)
    s += f.icpMatch === "strong" ? 15 : f.icpMatch === "moderate" ? 10 : 4;

    // Format efficiency (max 10)
    const fs = { dinner: 10, roundtable: 9, workshop: 8, "happy hour": 7, conference: 5, webinar: 6, "field event": 7 };
    s += fs[f.format] || 6;

    return Math.min(s, 100);
  };

  const run = async () => {
    setLoading(true);
    const localScore = calcScore();
    setScore(localScore);

    try {
      const r = await onApiCall(`You are TARA, a strategic field marketing advisor. You've managed $5M+ in event budgets. You are DIRECT, SPECIFIC, and OPINIONATED. No hedging.

Before giving your verdict, consider every data point carefully. If something is missing or feels off, say so.

EVENT DETAILS:
- Name: "${f.name || "Unnamed"}"
- Format: ${f.format}
- City: ${f.city || "Not specified"}
- Budget: $${f.budget || "Not specified"}
- Target audience: ${f.audience} people
- Leads in pipeline (this region): ${f.leadsInPipeline || "Not provided — this is a red flag"}
- Known ICP leads in this city: ${f.leadsInCity || "Not provided — this is a red flag"}
- Sales commitment to filling seats: ${f.salesCommitment}
- ICP match for this format: ${f.icpMatch}
- Strategic goal: ${f.goal}
- Topic/theme: ${f.topic || "Not specified"}
- Competitor events in same timeframe: ${f.competitorEvents || "Unknown"}
- Existing relationships in this city: ${f.existingRelationships || "Unknown"}

LOCAL FEASIBILITY SCORE: ${localScore}/100

INSTRUCTIONS:
1. VERDICT: "GO ✓", "NO-GO ✗", or "CONDITIONAL ⚡" — with a one-sentence rationale that doesn't hedge.
2. SCORE BREAKDOWN: What's driving the score up or down across budget efficiency, pipeline density, city coverage, sales alignment, ICP fit, format choice.
3. MISSING CONTEXT: If any critical info was "Not provided" or "Unknown", call it out bluntly. Example: "You didn't tell me how many ICP leads are in this city. Without that, you're flying blind on fill rate."
4. RED FLAGS: Be specific. "Budget is $1,000/head for a dinner of 15 — you're overpaying" or "Only 3 ICP leads in Chicago means 80%+ cold outreach which tanks acceptance rates for dinners."
5. GREEN FLAGS: What's genuinely working in favor.
6. CONDITIONS (if conditional): Exact conditions that must be true before committing. "Only proceed if sales confirms 8+ attendees by [2 weeks before event date]."
7. ALTERNATIVE: If score < 60, suggest a better use of the same budget. Different format? Different city? Different scale?
8. EXPECTED OUTCOMES: Realistic ranges for SALs, pipeline, meetings. Don't inflate.
9. QUESTIONS TARA WOULD ASK: 2-3 follow-up questions you'd ask the marketer before fully committing. These should be the questions that could flip the verdict.

Format as JSON: {verdict, verdict_rationale, score, score_breakdown, missing_context (array), red_flags (array), green_flags (array), conditions (array), alternative, expected_outcomes, follow_up_questions (array)}

No preamble. No markdown fences. Just JSON.`);
      setResults(r);
    } catch (e) { setResults({ error: e.message }); }
    setLoading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <Field label="Event name" t={t}>
        <Input t={t} placeholder="Q2 CISO Roundtable NYC" value={f.name} onChange={(e) => u("name", e.target.value)} />
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <Field label="Format" t={t}>
          <Chips t={t} options={["dinner", "roundtable", "workshop", "happy hour", "conference", "webinar", "field event"]} selected={f.format} onSelect={(v) => u("format", v)} />
        </Field>
        <Field label="City" t={t}>
          <Input t={t} placeholder="San Francisco" value={f.city} onChange={(e) => u("city", e.target.value)} />
        </Field>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
        <Field label="Total budget ($)" t={t}>
          <Input t={t} type="number" placeholder="15000" value={f.budget} onChange={(e) => u("budget", e.target.value)} />
        </Field>
        <Field label="Target audience size" t={t}>
          <Input t={t} type="number" placeholder="15" value={f.audience} onChange={(e) => u("audience", e.target.value)} />
        </Field>
        <Field label="Topic / theme" t={t}>
          <Input t={t} placeholder="AI compliance challenges" value={f.topic} onChange={(e) => u("topic", e.target.value)} />
        </Field>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <Field label="Leads in pipeline (this region)" t={t}>
          <Input t={t} type="number" placeholder="25" value={f.leadsInPipeline} onChange={(e) => u("leadsInPipeline", e.target.value)} />
        </Field>
        <Field label="Known ICP leads in this city" t={t}>
          <Input t={t} type="number" placeholder="40" value={f.leadsInCity} onChange={(e) => u("leadsInCity", e.target.value)} />
        </Field>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <Field label="Sales commitment to filling seats" t={t}>
          <Chips t={t} options={["low", "medium", "high"]} selected={f.salesCommitment} onSelect={(v) => u("salesCommitment", v)} />
        </Field>
        <Field label="ICP match for this format" t={t}>
          <Chips t={t} options={["weak", "moderate", "strong"]} selected={f.icpMatch} onSelect={(v) => u("icpMatch", v)} />
        </Field>
      </div>

      <Field label="Strategic goal" t={t}>
        <Chips t={t} options={["pipeline generation", "brand awareness", "customer expansion", "executive relationships", "partner development"]} selected={f.goal} onSelect={(v) => u("goal", v)} />
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <Field label="Competitor events same timeframe?" t={t}>
          <Input t={t} placeholder="e.g. Drata hosting dinner same week" value={f.competitorEvents} onChange={(e) => u("competitorEvents", e.target.value)} />
        </Field>
        <Field label="Existing relationships in city?" t={t}>
          <Input t={t} placeholder="e.g. 3 active champions, 2 closed-won" value={f.existingRelationships} onChange={(e) => u("existingRelationships", e.target.value)} />
        </Field>
      </div>

      <PrimaryBtn t={t} onClick={run} disabled={loading} label={loading ? "Running feasibility check..." : "Run Feasibility Check"} />

      {/* Score gauge */}
      {score !== null && <ScoreGauge score={score} t={t} />}

      {results && <Results data={results} t={t} />}
    </div>
  );
}

function ScoreGauge({ score, t }) {
  const color = score >= 70 ? t.green : score >= 45 ? t.yellow : t.red;
  const verdict = score >= 70 ? "GO" : score >= 45 ? "CONDITIONAL" : "NO-GO";
  const symbol = score >= 70 ? "✓" : score >= 45 ? "⚡" : "✗";
  const msg = score >= 70 ? "This event is worth your time and budget." : score >= 45 ? "Proceed only if specific conditions are met." : "Reconsider. There are better uses for this budget.";

  return (
    <div style={{ textAlign: "center", padding: "24px 0" }}>
      <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ width: "110px", height: "110px", borderRadius: "50%", border: `3px solid ${color}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: "32px", fontWeight: 700, color, fontFamily: FONT }}>{score}</span>
          <span style={{ fontSize: "10px", color: t.textMuted, fontFamily: FONT_UI }}>/100</span>
        </div>
        <div style={{ marginTop: "12px", fontSize: "14px", fontFamily: FONT_UI, fontWeight: 700, letterSpacing: "2px", color }}>{symbol} {verdict}</div>
        <div style={{ marginTop: "4px", fontSize: "14px", color: t.textMuted, fontFamily: FONT, fontStyle: "italic" }}>{msg}</div>
      </div>
    </div>
  );
}

// ============================================================
// BUDGET BUILDER
// ============================================================
function BudgetBuilder({ onApiCall, t }) {
  const [items, setItems] = useState([
    { id: 1, cat: "Venue & F&B", desc: "Private dining room + dinner", cost: "" },
    { id: 2, cat: "Outreach", desc: "Design, printing, digital invites", cost: "" },
    { id: 3, cat: "Materials", desc: "Collateral, signage, name tags", cost: "" },
    { id: 4, cat: "AV & Tech", desc: "Mic, screen, recording", cost: "" },
    { id: 5, cat: "Staffing", desc: "Event manager, registration", cost: "" },
    { id: 6, cat: "Travel", desc: "Team flights, hotels, ground", cost: "" },
    { id: 7, cat: "Speaker", desc: "Honorarium or travel costs", cost: "" },
    { id: 8, cat: "Swag & Gifts", desc: "Attendee gifts, branded items", cost: "" },
    { id: 9, cat: "Content Capture", desc: "Photographer, videographer", cost: "" },
  ]);
  const [city, setCity] = useState("");
  const [eventType, setEventType] = useState("dinner");
  const [pax, setPax] = useState("15");
  const [aiResult, setAiResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const up = (id, field, val) => setItems((p) => p.map((i) => i.id === id ? { ...i, [field]: val } : i));
  const add = () => setItems((p) => [...p, { id: Date.now(), cat: "", desc: "", cost: "" }]);
  const del = (id) => items.length > 1 && setItems((p) => p.filter((i) => i.id !== id));

  const sub = items.reduce((s, i) => s + (parseFloat(i.cost) || 0), 0);
  const cont = sub * 0.1;
  const total = sub + cont;
  const pp = parseInt(pax) > 0 ? total / parseInt(pax) : 0;

  const getEst = async () => {
    if (!city.trim()) return;
    setLoading(true);
    try {
      const r = await onApiCall(`You are TARA. Give realistic cost estimates for a ${eventType} in ${city} for ${pax} people. Cover: venue/F&B, outreach, materials, AV, staffing, travel (team of 2), speaker, swag, content capture. Be specific to ${city} pricing. Return ONLY a JSON array: {category, low, high, note}. No preamble.`);
      setAiResult(r);
    } catch (e) { setAiResult({ error: e.message }); }
    setLoading(false);
  };

  const exportBudget = () => {
    let txt = `TARA Budget — ${city || "TBD"} — ${pax} pax — ${eventType}\n${"─".repeat(55)}\n\n`;
    items.forEach((i) => { txt += `${(i.cat || "—").padEnd(22)} $${String(parseFloat(i.cost) || 0).padStart(8)}  ${i.desc}\n`; });
    txt += `${"─".repeat(55)}\nContingency (10%)      $${String(Math.round(cont)).padStart(8)}\nTOTAL                  $${String(Math.round(total)).padStart(8)}\nPer person             $${String(Math.round(pp)).padStart(8)}\n`;
    navigator.clipboard.writeText(txt);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
        <Field label="City" t={t}><Input t={t} placeholder="San Francisco" value={city} onChange={(e) => setCity(e.target.value)} /></Field>
        <Field label="Event type" t={t}><Chips t={t} options={["dinner", "roundtable", "workshop", "happy hour", "booth"]} selected={eventType} onSelect={setEventType} /></Field>
        <Field label="Guests" t={t}><Input t={t} type="number" value={pax} onChange={(e) => setPax(e.target.value)} /></Field>
      </div>

      <div style={{ textAlign: "center" }}>
        <button onClick={getEst} disabled={loading || !city.trim()} style={{ padding: "10px 28px", border: `1px solid ${t.border}`, borderRadius: "4px", background: "transparent", color: loading ? t.textMuted : t.yellow, fontSize: "13px", fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "0.5px", cursor: loading ? "not-allowed" : "pointer" }}>
          {loading ? "Estimating..." : "✦ Get AI Cost Estimates"}
        </button>
      </div>
      {aiResult && <Results data={aiResult} t={t} />}

      {/* Table */}
      <div style={{ border: `1px solid ${t.border}`, borderRadius: "4px", overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 2.5fr 120px 28px", padding: "12px 16px", background: t.yellowLight, borderBottom: `1px solid ${t.border}` }}>
          {["Category", "Description", "Cost ($)", ""].map((h) => <span key={h} style={{ color: t.textMuted, fontSize: "11px", fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "0.5px", textTransform: "uppercase" }}>{h}</span>)}
        </div>
        {items.map((item) => (
          <div key={item.id} style={{ display: "grid", gridTemplateColumns: "2fr 2.5fr 120px 28px", padding: "4px 16px", borderBottom: `1px solid ${t.border}`, alignItems: "center" }}>
            <input value={item.cat} onChange={(e) => up(item.id, "cat", e.target.value)} style={{ background: "none", border: "none", color: t.text, fontSize: "15px", fontFamily: FONT, outline: "none", padding: "10px 0" }} />
            <input value={item.desc} onChange={(e) => up(item.id, "desc", e.target.value)} style={{ background: "none", border: "none", color: t.textSec, fontSize: "14px", fontFamily: FONT, outline: "none", padding: "10px 0" }} />
            <input type="number" value={item.cost} onChange={(e) => up(item.id, "cost", e.target.value)} placeholder="0" style={{ background: "none", border: `1px solid ${t.border}`, borderRadius: "4px", color: t.text, fontSize: "14px", fontFamily: FONT_UI, outline: "none", padding: "8px", width: "100%", boxSizing: "border-box" }} />
            <button onClick={() => del(item.id)} style={{ background: "none", border: "none", color: t.textMuted, cursor: "pointer", fontSize: "16px" }}>×</button>
          </div>
        ))}
        <button onClick={add} style={{ width: "100%", padding: "12px", background: "none", border: "none", borderTop: `1px solid ${t.border}`, color: t.textMuted, fontSize: "13px", fontFamily: FONT_UI, cursor: "pointer" }}>+ add line item</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px" }}>
        <Stat t={t} label="Subtotal" value={`$${Math.round(sub).toLocaleString()}`} />
        <Stat t={t} label="Contingency" value={`$${Math.round(cont).toLocaleString()}`} />
        <Stat t={t} label="Total" value={`$${Math.round(total).toLocaleString()}`} />
        <Stat t={t} label="Per Person" value={`$${Math.round(pp)}`} />
      </div>
      <div style={{ textAlign: "center" }}>
        <SmallBtn t={t} label="Copy Budget to Clipboard" onClick={exportBudget} />
      </div>
    </div>
  );
}

// ============================================================
// EVENT ROI
// ============================================================
function EventROI({ onApiCall, t }) {
  const [f, sF] = useState({ name: "", cost: "", att: "", meet: "", sals: "", pipe: "", deals: "", rev: "", content: "", rels: "" });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const u = (k, v) => sF((p) => ({ ...p, [k]: v }));

  const cost = parseFloat(f.cost) || 0;
  const att = parseInt(f.att) || 1;
  const meet = parseInt(f.meet) || 0;
  const sals = parseInt(f.sals) || 0;
  const pipe = parseFloat(f.pipe) || 0;
  const rev = parseFloat(f.rev) || 0;

  const cpa = cost / att;
  const cpm = meet > 0 ? cost / meet : null;
  const cps = sals > 0 ? cost / sals : null;
  const ratio = cost > 0 ? pipe / cost : 0;
  const roiPct = cost > 0 ? ((rev - cost) / cost) * 100 : 0;

  const run = async () => {
    setLoading(true);
    try {
      const r = await onApiCall(`You are TARA, a field marketing ROI analyst. Be direct and specific.

EVENT: "${f.name || "Event"}"
- Cost: $${f.cost || "0"}, Attendees: ${f.att || "0"}
- Meetings: ${f.meet || "0"}, SALs: ${f.sals || "0"}, Deals: ${f.deals || "0"}
- Pipeline: $${f.pipe || "0"}, Revenue: $${f.rev || "0"}
- Content pieces: ${f.content || "0"}, Strategic relationships: ${f.rels || "0"}

METRICS: Cost/attendee $${Math.round(cpa)}, Cost/meeting ${cpm ? "$" + Math.round(cpm) : "N/A"}, Cost/SAL ${cps ? "$" + Math.round(cps) : "N/A"}, Pipeline:Cost ${ratio.toFixed(1)}x, ROI ${roiPct.toFixed(1)}%

Provide:
1. grade: A-F with one-line rationale
2. benchmarks: How these compare to B2B field marketing averages (specific numbers)
3. what_worked: Array of strings
4. underperformed: Array of strings
5. hidden_value: Untracked value with estimated_total
6. optimization: Array of {change, expected_impact}
7. exec_summary: 2 sentences for leadership

Return ONLY JSON. No preamble.`);
      setResults(r);
    } catch (e) { setResults({ error: e.message }); }
    setLoading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <Field label="Event name" t={t}><Input t={t} placeholder="CISO Dinner SF — Feb 2026" value={f.name} onChange={(e) => u("name", e.target.value)} /></Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <Field label="Total cost ($)" t={t}><Input t={t} type="number" placeholder="15000" value={f.cost} onChange={(e) => u("cost", e.target.value)} /></Field>
        <Field label="Attendees" t={t}><Input t={t} type="number" placeholder="12" value={f.att} onChange={(e) => u("att", e.target.value)} /></Field>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
        <Field label="Meetings booked" t={t}><Input t={t} type="number" placeholder="8" value={f.meet} onChange={(e) => u("meet", e.target.value)} /></Field>
        <Field label="SALs created" t={t}><Input t={t} type="number" placeholder="4" value={f.sals} onChange={(e) => u("sals", e.target.value)} /></Field>
        <Field label="Deals closed" t={t}><Input t={t} type="number" placeholder="1" value={f.deals} onChange={(e) => u("deals", e.target.value)} /></Field>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <Field label="Pipeline generated ($)" t={t}><Input t={t} type="number" placeholder="250000" value={f.pipe} onChange={(e) => u("pipe", e.target.value)} /></Field>
        <Field label="Revenue attributed ($)" t={t}><Input t={t} type="number" placeholder="75000" value={f.rev} onChange={(e) => u("rev", e.target.value)} /></Field>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <Field label="Content pieces" t={t}><Input t={t} type="number" placeholder="5" value={f.content} onChange={(e) => u("content", e.target.value)} /></Field>
        <Field label="Strategic relationships" t={t}><Input t={t} type="number" placeholder="3" value={f.rels} onChange={(e) => u("rels", e.target.value)} /></Field>
      </div>

      {f.cost && f.att && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "10px" }}>
          <Stat t={t} label="Cost/Attendee" value={`$${Math.round(cpa)}`} />
          <Stat t={t} label="Cost/Meeting" value={cpm ? `$${Math.round(cpm)}` : "—"} />
          <Stat t={t} label="Cost/SAL" value={cps ? `$${Math.round(cps)}` : "—"} />
          <Stat t={t} label="Pipe:Cost" value={`${ratio.toFixed(1)}x`} />
          <Stat t={t} label="ROI" value={`${roiPct.toFixed(0)}%`} />
        </div>
      )}

      <PrimaryBtn t={t} onClick={run} disabled={loading || !f.cost} label={loading ? "Analysing..." : "Calculate ROI"} />
      {results && <Results data={results} t={t} />}
    </div>
  );
}

// ============================================================
// SHARED UI COMPONENTS
// ============================================================
function Field({ label, t, children }) {
  return (
    <div>
      <label style={{ display: "block", color: t.textSec, fontSize: "12px", fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: "8px", fontFamily: FONT_UI }}>{label}</label>
      {children}
    </div>
  );
}

function Input({ t, ...props }) {
  return <input {...props} style={{ width: "100%", padding: "14px 16px", background: t.input, border: `1px solid ${t.border}`, borderRadius: "4px", color: t.text, fontSize: "16px", fontFamily: FONT, outline: "none", boxSizing: "border-box", ...(props.style || {}) }} />;
}

function Chips({ t, options, selected, onSelect }) {
  return (
    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
      {options.map((o) => (
        <button key={o} onClick={() => onSelect(o)} style={{
          padding: "8px 16px", borderRadius: "4px", cursor: "pointer", fontSize: "13px", fontWeight: 600,
          fontFamily: FONT_UI, transition: "all 0.2s",
          background: selected === o ? t.yellow : "transparent",
          color: selected === o ? "#111" : t.textSec,
          border: `1px solid ${selected === o ? t.yellow : t.border}`,
        }}>{o}</button>
      ))}
    </div>
  );
}

function PrimaryBtn({ t, onClick, disabled, label }) {
  return (
    <div style={{ textAlign: "center", paddingTop: "4px" }}>
      <button onClick={onClick} disabled={disabled} style={{
        padding: "14px 48px", borderRadius: "4px", border: "none",
        background: disabled ? t.border : "#111111", color: disabled ? t.textMuted : "#f0f0f0",
        fontSize: "14px", fontWeight: 700, fontFamily: FONT_UI,
        letterSpacing: "0.5px", cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1, transition: "all 0.2s",
      }}>{label}</button>
    </div>
  );
}

function Stat({ t, label, value }) {
  return (
    <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: "4px", padding: "16px", textAlign: "center" }}>
      <div style={{ color: t.textMuted, fontSize: "10px", fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "6px" }}>{label}</div>
      <div style={{ color: t.text, fontSize: "20px", fontFamily: FONT, fontWeight: 600 }}>{value}</div>
    </div>
  );
}

function SmallBtn({ t, label, onClick }) {
  return <button onClick={onClick} style={{ background: "transparent", border: `1px solid ${t.border}`, color: t.textSec, padding: "6px 16px", borderRadius: "4px", cursor: "pointer", fontSize: "12px", fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "0.3px" }}>{label}</button>;
}

// ============================================================
// RESULTS — robust parser + structured cards
// ============================================================
function Results({ data, t }) {
  const [raw, setRaw] = useState(false);

  if (data?.error) return <div style={{ padding: "16px", background: `${t.red}11`, border: `1px solid ${t.red}33`, borderRadius: "4px" }}><p style={{ color: t.red, margin: 0, fontSize: "14px", fontFamily: FONT }}>{data.error}</p></div>;

  const text = typeof data === "string" ? data : JSON.stringify(data, null, 2);

  let parsed = null;
  if (!raw) {
    try { parsed = JSON.parse(text.trim()); } catch {}
    if (!parsed) { try { const m = text.match(/```(?:json)?\s*\n?([\s\S]*?)```/); if (m) parsed = JSON.parse(m[1].trim()); } catch {} }
    if (!parsed) {
      try {
        const s = text.search(/[\[{]/);
        if (s !== -1) {
          const o = text[s], c = o === "[" ? "]" : "}";
          let d = 0, e = -1;
          for (let i = s; i < text.length; i++) { if (text[i] === o) d++; else if (text[i] === c) { d--; if (d === 0) { e = i; break; } } }
          if (e !== -1) parsed = JSON.parse(text.substring(s, e + 1));
        }
      } catch {}
    }
  }

  return (
    <div style={{ marginTop: "12px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
        <span style={{ color: t.text, fontSize: "12px", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", fontFamily: FONT_UI }}>Results</span>
        <div style={{ display: "flex", gap: "6px" }}>
          <SmallBtn t={t} label={raw ? "Cards" : "Raw"} onClick={() => setRaw(!raw)} />
          <SmallBtn t={t} label="Copy" onClick={() => navigator.clipboard.writeText(text)} />
        </div>
      </div>
      {parsed && !raw ? <Structured data={parsed} t={t} /> : (
        <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: "4px", padding: "24px", maxHeight: "500px", overflowY: "auto", whiteSpace: "pre-wrap", fontFamily: FONT, fontSize: "15px", lineHeight: "1.9", color: t.textSec }}>{text}</div>
      )}
    </div>
  );
}

function Structured({ data, t }) {
  if (Array.isArray(data)) return <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>{data.map((item, i) => <Card key={i} item={item} index={i} t={t} />)}</div>;
  if (typeof data === "object" && data !== null) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {Object.entries(data).map(([key, value]) => (
          <div key={key}>
            <div style={{ color: t.yellow, fontSize: "11px", fontWeight: 700, letterSpacing: "1.5px", textTransform: "uppercase", fontFamily: FONT_UI, marginBottom: "10px" }}>{key.replace(/_/g, " ")}</div>
            {Array.isArray(value) ? <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>{value.map((v, i) => typeof v === "object" ? <Card key={i} item={v} index={i} t={t} /> : <div key={i} style={{ color: t.textSec, fontSize: "15px", fontFamily: FONT, lineHeight: "1.8", paddingLeft: "12px", borderLeft: `2px solid ${t.yellowLight}` }}>{String(v)}</div>)}</div>
              : typeof value === "string" || typeof value === "number" ? <div style={{ color: t.textSec, fontSize: "15px", fontFamily: FONT, lineHeight: "1.8" }}>{String(value)}</div>
              : typeof value === "object" && value !== null ? <Card item={value} index={0} t={t} /> : null}
          </div>
        ))}
      </div>
    );
  }
  return <div style={{ color: t.textSec, fontFamily: FONT }}>{String(data)}</div>;
}

function Card({ item, t, index }) {
  if (!item || typeof item !== "object") return <div style={{ ...cardS(t), color: t.textSec, fontFamily: FONT }}>{String(item)}</div>;

  // Title extraction — with correct operator precedence
  const titleKeys = ["name", "company", "brand", "category", "grade"];
  let title = null;
  for (const k of titleKeys) { if (item[k]) { title = String(item[k]); break; } }

  const renderVal = (v) => {
    if (v == null) return "—";
    if (typeof v !== "object") return String(v);
    if (Array.isArray(v)) return v.map((x, i) => <div key={i} style={{ paddingLeft: "10px", borderLeft: `2px solid ${t.border}`, marginBottom: "4px", fontSize: "14px", fontFamily: FONT, color: t.textSec, lineHeight: "1.7" }}>{typeof x === "object" ? Object.entries(x).map(([k, val]) => `${k.replace(/_/g, " ")}: ${val}`).join(" · ") : String(x)}</div>);
    return Object.entries(v).map(([k, val]) => <div key={k} style={{ fontSize: "14px", fontFamily: FONT, color: t.textSec }}><span style={{ color: t.textMuted }}>{k.replace(/_/g, " ")}:</span> {String(val)}</div>);
  };

  return (
    <div style={cardS(t)}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: title ? "12px" : "0" }}>
        <span style={{ color: t.yellow, fontSize: "13px", fontFamily: FONT_UI, fontWeight: 700 }}>{String(index + 1).padStart(2, "0")}</span>
        {title && <span style={{ color: t.text, fontSize: "18px", fontFamily: FONT, fontWeight: 600 }}>{title}</span>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 24px", marginLeft: "32px" }}>
        {Object.entries(item).filter(([k]) => !titleKeys.includes(k)).map(([key, value]) => {
          const wide = (typeof value === "string" && value.length > 50) || Array.isArray(value) || (typeof value === "object" && value !== null);
          return (
            <div key={key} style={{ marginBottom: "6px", gridColumn: wide ? "1 / -1" : "auto" }}>
              <div style={{ color: t.textMuted, fontSize: "10px", fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "3px" }}>{key.replace(/_/g, " ")}</div>
              <div style={{ color: t.textSec, fontSize: "15px", fontFamily: FONT, lineHeight: "1.7" }}>{renderVal(value)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const cardS = (t) => ({ background: t.card, border: `1px solid ${t.border}`, borderRadius: "4px", padding: "18px 20px" });

// ============================================================
// API KEY MODAL
// ============================================================
function KeyModal({ onSave, onSkip }) {
  const [key, setKey] = useState("");
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, backdropFilter: "blur(4px)" }}>
      <div style={{ background: "#fff", border: "1px solid #e2e0dc", borderRadius: "6px", padding: "48px", maxWidth: "440px", width: "90%", textAlign: "center" }}>
        <div style={{ fontSize: "28px", fontFamily: FONT, fontWeight: 600, color: "#111", marginBottom: "4px" }}>T.A.R.A.</div>
        <div style={{ fontSize: "11px", color: "#888", fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "28px" }}>Your Field Marketing Assistant</div>
        <p style={{ color: "#555", fontSize: "15px", lineHeight: "1.7", fontFamily: FONT, marginBottom: "24px" }}>Enter your Anthropic API key for AI-powered results, or explore with templates.</p>
        <input style={{ width: "100%", padding: "14px 16px", background: "#fafaf8", border: "1px solid #e2e0dc", borderRadius: "4px", color: "#111", fontSize: "14px", fontFamily: FONT_UI, outline: "none", boxSizing: "border-box", marginBottom: "20px", textAlign: "center" }} type="password" placeholder="sk-ant-..." value={key} onChange={(e) => setKey(e.target.value)} onKeyDown={(e) => e.key === "Enter" && key.trim() && onSave(key)} />
        <div style={{ display: "flex", gap: "12px" }}>
          <button onClick={() => onSave(key)} disabled={!key.trim()} style={{ flex: 1, padding: "14px", border: "none", borderRadius: "4px", background: key.trim() ? "#111" : "#ddd", color: key.trim() ? "#f0f0f0" : "#999", fontSize: "13px", fontWeight: 700, fontFamily: FONT_UI, letterSpacing: "0.5px", cursor: key.trim() ? "pointer" : "not-allowed" }}>Connect</button>
          <button onClick={onSkip} style={{ flex: 1, padding: "14px", border: "1px solid #e2e0dc", borderRadius: "4px", background: "transparent", color: "#555", fontSize: "13px", fontWeight: 700, fontFamily: FONT_UI, letterSpacing: "0.5px", cursor: "pointer" }}>Use Templates</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TEMPLATES
// ============================================================
const TPL = {
  venue: "Connect your API key for specific venue recommendations with room names, F&B minimums, and pricing.",
  feasibility: "The feasibility score calculates locally without an API key. Connect one for TARA's full analysis: red flags, missing context callouts, alternative recommendations, and the follow-up questions she'd ask before committing budget.",
  budget: "Budget builder works without an API key. Connect one for city-specific cost estimates.",
  roi: "ROI metrics calculate live as you type. Connect an API key for performance grading, benchmarks, and exec summaries.",
};

// ============================================================
// MAIN APP
// ============================================================
export default function TARA() {
  const [tab, setTab] = useState("venue");
  const [apiKey, setApiKey] = useState(null);
  const [showModal, setShowModal] = useState(true);
  const [theme, setTheme] = useState("light");

  const t = theme === "dark" ? dark : light;
  const activeTab = TABS.find((x) => x.id === tab);

  const callApi = useCallback(async (prompt) => {
    if (!apiKey) return TPL[tab] || "Connect your API key.";
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 4096, messages: [{ role: "user", content: prompt }] }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error?.message || "API error"); }
      const d = await res.json();
      return d.content?.[0]?.text || "No response.";
    } catch (e) { return { error: e.message }; }
  }, [apiKey, tab]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Open+Sans:wght@400;500;600;700&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        input:focus { border-color: ${t.yellow} !important; }
        input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; }
        input[type=number] { -moz-appearance: textfield; }
        button:hover:not(:disabled) { opacity: 0.88; }
        ::selection { background: ${t.yellow}; color: #111; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: ${t.border}; }
      `}</style>

      {showModal && <KeyModal onSave={(k) => { setApiKey(k); setShowModal(false); }} onSkip={() => setShowModal(false)} />}

      <div style={{ minHeight: "100vh", background: t.bg, fontFamily: FONT, color: t.text, transition: "background 0.3s, color 0.3s" }}>
        {/* Header */}
        <header style={{ borderBottom: `1px solid ${t.border}`, padding: "18px 40px", display: "flex", alignItems: "center", justifyContent: "space-between", background: t.card }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: "14px" }}>
            <span style={{ fontSize: "26px", fontFamily: FONT, fontWeight: 600, color: t.text }}>TARA</span>
            <span style={{ fontSize: "11px", color: t.textMuted, fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "1px", textTransform: "uppercase" }}>Your Field Marketing Assistant</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} style={{ background: "none", border: `1px solid ${t.border}`, borderRadius: "4px", color: t.textMuted, padding: "6px 14px", cursor: "pointer", fontSize: "12px", fontFamily: FONT_UI, fontWeight: 600 }}>
              {theme === "dark" ? "☀ Light" : "☾ Dark"}
            </button>
            <button onClick={() => setShowModal(true)} style={{ background: "none", border: "none", color: t.textMuted, fontSize: "12px", fontFamily: FONT_UI, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: apiKey ? t.green : t.textMuted }} />
              {apiKey ? "Connected" : "Template Mode"}
            </button>
          </div>
        </header>

        {/* Tabs */}
        <nav style={{ borderBottom: `1px solid ${t.border}`, padding: "0 40px", background: t.card, display: "flex" }}>
          {TABS.map((x) => (
            <button key={x.id} onClick={() => setTab(x.id)} style={{
              padding: "16px 28px", border: "none", borderBottom: tab === x.id ? `2px solid ${t.yellow}` : "2px solid transparent",
              background: "none", color: tab === x.id ? t.text : t.textMuted,
              fontSize: "14px", fontWeight: tab === x.id ? 700 : 500, fontFamily: FONT_UI,
              cursor: "pointer", transition: "all 0.2s",
            }}>{x.label}</button>
          ))}
        </nav>

        {/* Subtitle */}
        <div style={{ padding: "16px 40px 0", maxWidth: "800px", margin: "0 auto" }}>
          <p style={{ color: t.textMuted, fontSize: "14px", fontFamily: FONT, fontStyle: "italic" }}>{activeTab?.desc}</p>
        </div>

        {/* Content */}
        <main style={{ maxWidth: "800px", margin: "0 auto", padding: "24px 40px 60px" }}>
          {tab === "venue" && <VenueFinder onApiCall={callApi} t={t} />}
          {tab === "feasibility" && <EventFeasibility onApiCall={callApi} t={t} />}
          {tab === "budget" && <BudgetBuilder onApiCall={callApi} t={t} />}
          {tab === "roi" && <EventROI onApiCall={callApi} t={t} />}
        </main>

        <footer style={{ textAlign: "center", padding: "20px", borderTop: `1px solid ${t.border}` }}>
          <span style={{ fontSize: "10px", color: t.textMuted, fontFamily: FONT_UI, fontWeight: 600, letterSpacing: "2px", textTransform: "uppercase" }}>T.A.R.A. — est. 2026</span>
        </footer>
      </div>
    </>
  );
}
