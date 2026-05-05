import { useState, useRef, useEffect } from "react";

// ── design tokens ──────────────────────────────────────────────
const T = {
  bg: "#0a0c10",
  surface: "#11141b",
  surfaceHigh: "#181d27",
  border: "#1e2535",
  borderHigh: "#2a3448",
  accent: "#4f8ef7",
  accentDim: "#1a2d52",
  accentGlow: "rgba(79,142,247,0.15)",
  green: "#36d17e",
  greenDim: "#0f3022",
  amber: "#f5a623",
  amberDim: "#3a2500",
  red: "#f05252",
  redDim: "#3a0f0f",
  text: "#e2e8f5",
  textMid: "#8896b3",
  textDim: "#4a5672",
  mono: "'JetBrains Mono', 'Fira Code', monospace",
  sans: "'DM Sans', sans-serif",
};

// ── helpers ────────────────────────────────────────────────────
const scoreColor = (s) =>
  s >= 80 ? T.green : s >= 55 ? T.amber : T.red;
const scoreBg = (s) =>
  s >= 80 ? T.greenDim : s >= 55 ? T.amberDim : T.redDim;
const scoreLabel = (s) =>
  s >= 80 ? "Excellent" : s >= 55 ? "Acceptable" : "Needs Work";

function parseEvalJSON(text) {
  try {
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const raw = match ? match[1] : text;
    return JSON.parse(raw.trim());
  } catch {
    return null;
  }
}

// ── API call ───────────────────────────────────────────────────
async function callClaude(messages, system = "") {
  const body = {
    model: "claude-sonnet-4-20250514",
    max_tokens: 1000,
    messages,
  };
  if (system) body.system = system;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return data.content?.[0]?.text ?? "";
}

// ── sub-components ─────────────────────────────────────────────

function Badge({ label, color, bg }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        padding: "3px 9px",
        borderRadius: 20,
        color,
        background: bg,
        border: `1px solid ${color}33`,
        fontFamily: T.sans,
      }}
    >
      {label}
    </span>
  );
}

function ScoreRing({ score, size = 72 }) {
  const r = (size / 2) * 0.78;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const c = scoreColor(score);
  return (
    <svg width={size} height={size} style={{ flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={T.border} strokeWidth={5} />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none"
        stroke={c}
        strokeWidth={5}
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ filter: `drop-shadow(0 0 6px ${c}88)` }}
      />
      <text
        x={size / 2} y={size / 2 + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={c}
        fontSize={size * 0.22}
        fontFamily={T.mono}
        fontWeight={700}
      >
        {score}
      </text>
    </svg>
  );
}

function DimBar({ label, score }) {
  const c = scoreColor(score);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 12, color: T.textMid, fontFamily: T.sans }}>{label}</span>
        <span style={{ fontSize: 12, color: c, fontFamily: T.mono, fontWeight: 600 }}>{score}</span>
      </div>
      <div style={{ height: 4, background: T.border, borderRadius: 4, overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${score}%`,
            background: c,
            borderRadius: 4,
            boxShadow: `0 0 8px ${c}66`,
            transition: "width 0.8s cubic-bezier(.4,0,.2,1)",
          }}
        />
      </div>
    </div>
  );
}

function VersionCard({ v, onSelect, selected }) {
  const border = selected ? T.accent : T.border;
  return (
    <div
      onClick={() => onSelect(v)}
      style={{
        padding: "12px 16px",
        borderRadius: 10,
        border: `1px solid ${border}`,
        background: selected ? T.accentDim : T.surface,
        cursor: "pointer",
        transition: "all 0.15s",
        marginBottom: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: T.mono, fontSize: 12, color: selected ? T.accent : T.textMid }}>
          v{v.version}
        </span>
        {v.score != null && (
          <Badge label={`${v.score}`} color={scoreColor(v.score)} bg={scoreBg(v.score)} />
        )}
      </div>
      <p style={{ fontFamily: T.sans, fontSize: 12, color: T.textMid, margin: "6px 0 0", lineHeight: 1.5, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
        {v.prompt}
      </p>
    </div>
  );
}

// ── main app ───────────────────────────────────────────────────
export default function PromptEvalSystem() {
  const [activeTab, setActiveTab] = useState("evaluate");
  const [prompt, setPrompt] = useState("");
  const [testInput, setTestInput] = useState("");
  const [task, setTask] = useState("summarization");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [compareA, setCompareA] = useState(null);
  const [compareB, setCompareB] = useState(null);
  const [compareResult, setCompareResult] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [refining, setRefining] = useState(false);
  const [refinedPrompt, setRefinedPrompt] = useState(null);
  const versionCounter = useRef(1);

  const TASKS = [
    { id: "summarization", label: "Summarization" },
    { id: "classification", label: "Classification" },
    { id: "qa", label: "Q&A / Retrieval" },
    { id: "generation", label: "Content Generation" },
    { id: "extraction", label: "Data Extraction" },
    { id: "reasoning", label: "Reasoning / Chain-of-Thought" },
  ];

  const EVAL_SYSTEM = `You are a rigorous prompt engineering evaluator. Given a prompt and a task type, evaluate it across 5 dimensions and return ONLY valid JSON — no markdown prose outside the JSON block.

Return this exact shape:
\`\`\`json
{
  "overall": <0-100>,
  "dimensions": {
    "clarity": <0-100>,
    "specificity": <0-100>,
    "robustness": <0-100>,
    "efficiency": <0-100>,
    "alignment": <0-100>
  },
  "strengths": ["...", "..."],
  "weaknesses": ["...", "..."],
  "suggestions": ["...", "..."],
  "hallucination_risk": "low|medium|high",
  "output_sample": "A short sample output this prompt would likely produce (≤60 words)"
}
\`\`\`
Dimension definitions:
- clarity: how unambiguous the instructions are
- specificity: how precisely the task and format are defined
- robustness: resilience to edge cases and adversarial inputs
- efficiency: token economy — no fluff or redundancy
- alignment: how well it matches the stated task type`;

  const COMPARE_SYSTEM = `You are a prompt engineering expert. Compare two prompts for the same task and return ONLY valid JSON.

Return:
\`\`\`json
{
  "winner": "A" | "B" | "tie",
  "margin": "slight" | "moderate" | "clear",
  "reasoning": "2–3 sentence analysis",
  "a_advantage": "Key strength of prompt A",
  "b_advantage": "Key strength of prompt B",
  "recommendation": "Actionable next step"
}
\`\`\``;

  const REFINE_SYSTEM = `You are a senior prompt engineer. Given a prompt, its evaluation scores, and weaknesses, rewrite the prompt to score higher. Return ONLY the improved prompt text — no explanation, no JSON, no markdown fences.`;

  async function runEvaluation() {
    if (!prompt.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const userMsg = `Task type: ${task}\n\nPrompt to evaluate:\n"""\n${prompt}\n"""${testInput ? `\n\nTest input context:\n"""\n${testInput}\n"""` : ""}`;
      const raw = await callClaude([{ role: "user", content: userMsg }], EVAL_SYSTEM);
      const parsed = parseEvalJSON(raw);
      if (parsed) {
        const entry = {
          version: versionCounter.current++,
          prompt,
          task,
          score: parsed.overall,
          eval: parsed,
          ts: new Date().toLocaleTimeString(),
        };
        setResult(entry);
        setHistory((h) => [entry, ...h]);
      }
    } finally {
      setLoading(false);
    }
  }

  async function runCompare() {
    if (!compareA || !compareB) return;
    setComparing(true);
    setCompareResult(null);
    try {
      const msg = `Task: ${compareA.task}\n\nPrompt A (v${compareA.version}, score ${compareA.score}):\n"""\n${compareA.prompt}\n"""\n\nPrompt B (v${compareB.version}, score ${compareB.score}):\n"""\n${compareB.prompt}\n"""`;
      const raw = await callClaude([{ role: "user", content: msg }], COMPARE_SYSTEM);
      const parsed = parseEvalJSON(raw);
      setCompareResult(parsed);
    } finally {
      setComparing(false);
    }
  }

  async function runRefine() {
    if (!result) return;
    setRefining(true);
    setRefinedPrompt(null);
    try {
      const dims = result.eval.dimensions;
      const msg = `Original prompt:\n"""\n${result.prompt}\n"""\n\nScores: overall=${result.score}, clarity=${dims.clarity}, specificity=${dims.specificity}, robustness=${dims.robustness}, efficiency=${dims.efficiency}, alignment=${dims.alignment}\n\nWeaknesses:\n${result.eval.weaknesses.map((w) => `- ${w}`).join("\n")}\n\nRewrite this prompt to address the weaknesses and improve all dimension scores.`;
      const refined = await callClaude([{ role: "user", content: msg }], REFINE_SYSTEM);
      setRefinedPrompt(refined.trim());
    } finally {
      setRefining(false);
    }
  }

  // ── styles ────────────────────────────────────────────────────
  const s = {
    app: {
      background: T.bg,
      minHeight: "100vh",
      fontFamily: T.sans,
      color: T.text,
      padding: "0 0 60px",
    },
    header: {
      borderBottom: `1px solid ${T.border}`,
      padding: "18px 28px",
      display: "flex",
      alignItems: "center",
      gap: 12,
      background: T.surface,
    },
    logo: {
      width: 32, height: 32,
      borderRadius: 8,
      background: T.accentDim,
      border: `1px solid ${T.accent}44`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 16,
    },
    title: { fontSize: 16, fontWeight: 700, color: T.text, letterSpacing: "-0.02em" },
    sub: { fontSize: 12, color: T.textDim, marginTop: 1 },
    tabs: {
      display: "flex",
      gap: 2,
      padding: "14px 28px 0",
      borderBottom: `1px solid ${T.border}`,
      background: T.surface,
    },
    tab: (active) => ({
      padding: "8px 18px",
      fontSize: 13,
      fontWeight: 500,
      cursor: "pointer",
      border: "none",
      background: "none",
      color: active ? T.accent : T.textMid,
      borderBottom: `2px solid ${active ? T.accent : "transparent"}`,
      fontFamily: T.sans,
      transition: "color 0.15s",
      marginBottom: -1,
    }),
    main: { padding: "28px 28px 0", maxWidth: 1100, margin: "0 auto" },
    grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 },
    card: {
      background: T.surface,
      border: `1px solid ${T.border}`,
      borderRadius: 12,
      padding: "20px 22px",
    },
    cardTitle: { fontSize: 12, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: T.textDim, marginBottom: 14 },
    textarea: {
      width: "100%",
      background: T.surfaceHigh,
      border: `1px solid ${T.border}`,
      borderRadius: 8,
      color: T.text,
      fontFamily: T.mono,
      fontSize: 13,
      padding: "12px 14px",
      resize: "vertical",
      outline: "none",
      lineHeight: 1.7,
      boxSizing: "border-box",
    },
    select: {
      background: T.surfaceHigh,
      border: `1px solid ${T.border}`,
      borderRadius: 8,
      color: T.text,
      fontFamily: T.sans,
      fontSize: 13,
      padding: "8px 12px",
      outline: "none",
      width: "100%",
    },
    btn: (variant = "primary") => ({
      padding: "10px 22px",
      borderRadius: 8,
      fontSize: 13,
      fontWeight: 600,
      cursor: "pointer",
      border: "none",
      fontFamily: T.sans,
      transition: "all 0.15s",
      background: variant === "primary" ? T.accent : variant === "ghost" ? "transparent" : T.surfaceHigh,
      color: variant === "primary" ? "#fff" : variant === "ghost" ? T.accent : T.textMid,
      boxShadow: variant === "primary" ? `0 0 20px ${T.accentGlow}` : "none",
    }),
    label: { fontSize: 12, color: T.textDim, marginBottom: 6, display: "block" },
    hint: { fontSize: 11, color: T.textDim, marginTop: 5, lineHeight: 1.5 },
    pill: (c, bg) => ({
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "4px 10px", borderRadius: 20,
      fontSize: 12, fontWeight: 500,
      color: c, background: bg, border: `1px solid ${c}44`,
    }),
  };

  // ── EVALUATE TAB ───────────────────────────────────────────────
  const EvalTab = () => (
    <div>
      <div style={{ ...s.grid2, marginBottom: 20 }}>
        {/* Left: inputs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={s.card}>
            <div style={s.cardTitle}>Task Type</div>
            <select style={s.select} value={task} onChange={(e) => setTask(e.target.value)}>
              {TASKS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>

          <div style={s.card}>
            <div style={s.cardTitle}>Prompt Under Test</div>
            <textarea
              style={{ ...s.textarea, minHeight: 180 }}
              placeholder="Paste your prompt here. Be as specific as possible..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>

          <div style={s.card}>
            <div style={s.cardTitle}>Test Input Context <span style={{ color: T.textDim, fontWeight: 400, textTransform: "none", letterSpacing: 0 }}>(optional)</span></div>
            <textarea
              style={{ ...s.textarea, minHeight: 90 }}
              placeholder="Add sample user input or context to evaluate prompt behavior..."
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
            />
            <div style={s.hint}>Providing test input helps the evaluator assess alignment and robustness more accurately.</div>
          </div>

          <button
            style={{ ...s.btn("primary"), width: "100%", padding: "12px 0", fontSize: 14, opacity: loading ? 0.6 : 1 }}
            onClick={runEvaluation}
            disabled={loading || !prompt.trim()}
          >
            {loading ? "Evaluating…" : "▶  Run Evaluation"}
          </button>
        </div>

        {/* Right: results */}
        <div>
          {!result && !loading && (
            <div style={{ ...s.card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 420, gap: 12, color: T.textDim }}>
              <div style={{ fontSize: 40 }}>⌬</div>
              <div style={{ fontSize: 14 }}>Run an evaluation to see results</div>
            </div>
          )}

          {loading && (
            <div style={{ ...s.card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 420, gap: 16 }}>
              <div style={{ width: 40, height: 40, border: `3px solid ${T.border}`, borderTopColor: T.accent, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
              <div style={{ fontSize: 13, color: T.textMid }}>Analyzing prompt quality…</div>
            </div>
          )}

          {result && !loading && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Score header */}
              <div style={{ ...s.card, display: "flex", alignItems: "center", gap: 20 }}>
                <ScoreRing score={result.score} size={80} />
                <div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: scoreColor(result.score), fontFamily: T.mono }}>{scoreLabel(result.score)}</div>
                  <div style={{ fontSize: 13, color: T.textMid, marginTop: 4 }}>Overall score · {result.task} · v{result.version}</div>
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <span style={s.pill(
                      result.eval.hallucination_risk === "low" ? T.green : result.eval.hallucination_risk === "medium" ? T.amber : T.red,
                      result.eval.hallucination_risk === "low" ? T.greenDim : result.eval.hallucination_risk === "medium" ? T.amberDim : T.redDim
                    )}>
                      ◉ {result.eval.hallucination_risk} hallucination risk
                    </span>
                  </div>
                </div>
              </div>

              {/* Dimensions */}
              <div style={s.card}>
                <div style={s.cardTitle}>Dimension Scores</div>
                {Object.entries(result.eval.dimensions).map(([k, v]) => (
                  <DimBar key={k} label={k.charAt(0).toUpperCase() + k.slice(1)} score={v} />
                ))}
              </div>

              {/* Strengths / Weaknesses */}
              <div style={{ ...s.grid2, gap: 12 }}>
                <div style={{ ...s.card, borderColor: T.greenDim }}>
                  <div style={{ ...s.cardTitle, color: T.green }}>Strengths</div>
                  {result.eval.strengths.map((s2, i) => (
                    <div key={i} style={{ fontSize: 13, color: T.text, marginBottom: 8, paddingLeft: 12, borderLeft: `2px solid ${T.green}`, lineHeight: 1.5 }}>{s2}</div>
                  ))}
                </div>
                <div style={{ ...s.card, borderColor: T.redDim }}>
                  <div style={{ ...s.cardTitle, color: T.red }}>Weaknesses</div>
                  {result.eval.weaknesses.map((w, i) => (
                    <div key={i} style={{ fontSize: 13, color: T.text, marginBottom: 8, paddingLeft: 12, borderLeft: `2px solid ${T.red}`, lineHeight: 1.5 }}>{w}</div>
                  ))}
                </div>
              </div>

              {/* Suggestions */}
              <div style={s.card}>
                <div style={s.cardTitle}>Improvement Suggestions</div>
                {result.eval.suggestions.map((sg, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10 }}>
                    <span style={{ color: T.accent, fontFamily: T.mono, fontSize: 12, marginTop: 2, flexShrink: 0 }}>{String(i + 1).padStart(2, "0")}</span>
                    <span style={{ fontSize: 13, color: T.textMid, lineHeight: 1.6 }}>{sg}</span>
                  </div>
                ))}
              </div>

              {/* Sample output */}
              <div style={s.card}>
                <div style={s.cardTitle}>Predicted Output Sample</div>
                <div style={{ fontFamily: T.mono, fontSize: 12, color: T.textMid, background: T.surfaceHigh, padding: "12px 14px", borderRadius: 8, lineHeight: 1.7 }}>
                  {result.eval.output_sample}
                </div>
              </div>

              {/* Refine button */}
              <div style={{ display: "flex", gap: 10 }}>
                <button style={{ ...s.btn("secondary"), flex: 1 }} onClick={runRefine} disabled={refining}>
                  {refining ? "Refining…" : "✦ AI Refine Prompt"}
                </button>
                <button style={{ ...s.btn("ghost") }} onClick={() => { setPrompt(result.prompt); setActiveTab("evaluate"); }}>
                  Clone to Editor
                </button>
              </div>

              {refinedPrompt && (
                <div style={{ ...s.card, borderColor: T.accent + "55" }}>
                  <div style={{ ...s.cardTitle, color: T.accent }}>AI-Refined Prompt</div>
                  <div style={{ fontFamily: T.mono, fontSize: 12, color: T.text, lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: 12 }}>{refinedPrompt}</div>
                  <button style={{ ...s.btn("primary") }} onClick={() => { setPrompt(refinedPrompt); setRefinedPrompt(null); }}>
                    Use This Prompt
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // ── HISTORY TAB ────────────────────────────────────────────────
  const HistoryTab = () => (
    <div>
      {history.length === 0 ? (
        <div style={{ ...s.card, textAlign: "center", padding: "60px 0", color: T.textDim }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>◻</div>
          <div>No evaluations yet. Run your first evaluation to see history.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {history.map((h) => (
            <div key={h.version} style={{ ...s.card, display: "flex", gap: 20, alignItems: "flex-start" }}>
              <ScoreRing score={h.score} size={60} />
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <span style={{ fontFamily: T.mono, fontSize: 12, color: T.textDim }}>v{h.version}</span>
                  <Badge label={h.task} color={T.accent} bg={T.accentDim} />
                  <span style={{ fontSize: 11, color: T.textDim, marginLeft: "auto" }}>{h.ts}</span>
                </div>
                <div style={{ fontFamily: T.mono, fontSize: 12, color: T.textMid, lineHeight: 1.6, marginBottom: 10, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                  {h.prompt}
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {Object.entries(h.eval.dimensions).map(([k, v]) => (
                    <span key={k} style={{ fontSize: 11, color: scoreColor(v), fontFamily: T.mono }}>
                      {k.slice(0, 3).toUpperCase()} {v}
                    </span>
                  ))}
                </div>
              </div>
              <button style={{ ...s.btn("ghost"), fontSize: 12, padding: "6px 14px" }} onClick={() => { setPrompt(h.prompt); setTask(h.task); setResult(h); setActiveTab("evaluate"); }}>
                Load
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ── COMPARE TAB ────────────────────────────────────────────────
  const CompareTab = () => (
    <div>
      <div style={{ ...s.grid2, marginBottom: 20 }}>
        <div style={s.card}>
          <div style={s.cardTitle}>Prompt A</div>
          {compareA ? (
            <div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <Badge label={`v${compareA.version}`} color={T.accent} bg={T.accentDim} />
                <Badge label={`Score ${compareA.score}`} color={scoreColor(compareA.score)} bg={scoreBg(compareA.score)} />
              </div>
              <div style={{ fontFamily: T.mono, fontSize: 12, color: T.textMid, lineHeight: 1.6, maxHeight: 120, overflow: "hidden" }}>{compareA.prompt}</div>
              <button style={{ ...s.btn("ghost"), fontSize: 12, marginTop: 10 }} onClick={() => setCompareA(null)}>Clear</button>
            </div>
          ) : (
            <div style={{ color: T.textDim, fontSize: 13 }}>Select from history below</div>
          )}
        </div>
        <div style={s.card}>
          <div style={s.cardTitle}>Prompt B</div>
          {compareB ? (
            <div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <Badge label={`v${compareB.version}`} color={T.accent} bg={T.accentDim} />
                <Badge label={`Score ${compareB.score}`} color={scoreColor(compareB.score)} bg={scoreBg(compareB.score)} />
              </div>
              <div style={{ fontFamily: T.mono, fontSize: 12, color: T.textMid, lineHeight: 1.6, maxHeight: 120, overflow: "hidden" }}>{compareB.prompt}</div>
              <button style={{ ...s.btn("ghost"), fontSize: 12, marginTop: 10 }} onClick={() => setCompareB(null)}>Clear</button>
            </div>
          ) : (
            <div style={{ color: T.textDim, fontSize: 13 }}>Select from history below</div>
          )}
        </div>
      </div>

      <button
        style={{ ...s.btn("primary"), marginBottom: 20, opacity: (!compareA || !compareB || comparing) ? 0.5 : 1 }}
        disabled={!compareA || !compareB || comparing}
        onClick={runCompare}
      >
        {comparing ? "Comparing…" : "⇌  Compare Prompts"}
      </button>

      {compareResult && (
        <div style={{ ...s.card, marginBottom: 20, borderColor: compareResult.winner === "A" ? T.accent + "66" : compareResult.winner === "B" ? T.green + "66" : T.border }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: T.text }}>
              {compareResult.winner === "tie" ? "Tie" : `Prompt ${compareResult.winner} Wins`}
            </div>
            <Badge label={compareResult.margin} color={T.amber} bg={T.amberDim} />
          </div>
          <div style={{ fontSize: 14, color: T.textMid, lineHeight: 1.7, marginBottom: 14 }}>{compareResult.reasoning}</div>
          <div style={s.grid2}>
            <div style={{ paddingLeft: 12, borderLeft: `2px solid ${T.accent}` }}>
              <div style={{ fontSize: 11, color: T.accent, fontWeight: 600, marginBottom: 4 }}>PROMPT A ADVANTAGE</div>
              <div style={{ fontSize: 13, color: T.text }}>{compareResult.a_advantage}</div>
            </div>
            <div style={{ paddingLeft: 12, borderLeft: `2px solid ${T.green}` }}>
              <div style={{ fontSize: 11, color: T.green, fontWeight: 600, marginBottom: 4 }}>PROMPT B ADVANTAGE</div>
              <div style={{ fontSize: 13, color: T.text }}>{compareResult.b_advantage}</div>
            </div>
          </div>
          <div style={{ marginTop: 14, padding: "10px 14px", background: T.surfaceHigh, borderRadius: 8 }}>
            <span style={{ fontSize: 11, color: T.textDim, fontWeight: 600 }}>RECOMMENDATION · </span>
            <span style={{ fontSize: 13, color: T.textMid }}>{compareResult.recommendation}</span>
          </div>
        </div>
      )}

      <div style={s.card}>
        <div style={s.cardTitle}>Select from History</div>
        {history.length === 0 ? (
          <div style={{ color: T.textDim, fontSize: 13 }}>No history yet. Run some evaluations first.</div>
        ) : (
          history.map((h) => (
            <VersionCard
              key={h.version}
              v={h}
              selected={compareA?.version === h.version || compareB?.version === h.version}
              onSelect={(v) => {
                if (!compareA) { setCompareA(v); return; }
                if (!compareB && compareA.version !== v.version) { setCompareB(v); return; }
              }}
            />
          ))
        )}
      </div>
    </div>
  );

  return (
    <div style={s.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap');
        * { box-sizing: border-box; }
        textarea:focus, select:focus { border-color: ${T.accent} !important; box-shadow: 0 0 0 3px ${T.accentGlow}; }
        button:hover:not(:disabled) { opacity: 0.85; transform: translateY(-1px); }
        button:active:not(:disabled) { transform: translateY(0); }
        @keyframes spin { to { transform: rotate(360deg); } }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: ${T.surface}; } ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }
      `}</style>

      <div style={s.header}>
        <div style={s.logo}>⌬</div>
        <div>
          <div style={s.title}>Prompt Eval System</div>
          <div style={s.sub}>AI-powered prompt engineering evaluation & optimization</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontFamily: T.mono, fontSize: 11, color: T.textDim }}>claude-sonnet-4</span>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: T.green, boxShadow: `0 0 6px ${T.green}` }} />
        </div>
      </div>

      <div style={s.tabs}>
        {[["evaluate", "Evaluate"], ["history", "History"], ["compare", "Compare"]].map(([id, label]) => (
          <button key={id} style={s.tab(activeTab === id)} onClick={() => setActiveTab(id)}>
            {label}
            {id === "history" && history.length > 0 && (
              <span style={{ marginLeft: 6, fontSize: 10, background: T.accentDim, color: T.accent, padding: "1px 6px", borderRadius: 10 }}>{history.length}</span>
            )}
          </button>
        ))}
      </div>

      <div style={s.main}>
        <div style={{ paddingTop: 24 }}>
          {activeTab === "evaluate" && <EvalTab />}
          {activeTab === "history" && <HistoryTab />}
          {activeTab === "compare" && <CompareTab />}
        </div>
      </div>
    </div>
  );
}
