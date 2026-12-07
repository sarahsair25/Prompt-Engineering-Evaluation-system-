

# ⌬ Prompt Engineering Evaluation System

> 
A React app that uses the Claude API to score, compare, and improve prompts


![Version](https://img.shields.io/badge/version-1.0.0-4f8ef7?style=flat-square)
![Model](https://img.shields.io/badge/model-claude--sonnet--4-36d17e?style=flat-square)
![Stack](https://img.shields.io/badge/stack-React%20%2B%20Claude%20API-f5a623?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-8896b3?style=flat-square)
---

## What This Is

Most prompt engineers test prompts by feel. This tool makes it measurable.

The **Prompt Engineering Evaluation System** is a full-stack React application powered by the Claude API that scores, analyzes, compares, and automatically refines LLM prompts — giving you objective, structured feedback instead of guesswork.I usually judge prompts by feel, and I wanted a way to measure them instead. You paste in a prompt, pick a task type, and the app gives you a score, a list of strengths and weaknesses, and ideas to make the prompt better.

## What it does
Evaluate. Paste a prompt and choose a task type
---

## Features

### Evaluate
Paste any prompt, select a task type, and get a full AI-generated evaluation in seconds:
● An overall score from 0 to 100
● A score for each of five things: clarity, specificity, robustness, efficiency, and alignment
● A hallucination risk rating: low, medium, or high
● Strengths and weaknesses
● Suggestions for improving the prompt, ranked by impact
●A sample of what the prompt would probably produce

- **Overall score** (0–100) with quality label
- **5-dimension breakdown**: Clarity · Specificity · Robustness · Efficiency · Alignment
- **Hallucination risk rating**: low / medium / high
- **Strengths & weaknesses** with specific, actionable observations
- **Improvement suggestions** ranked by impact
- **Predicted output sample** — what the prompt would likely produce

### AI Refine
 One click, and Claude rewrites your prompt to fix its weak spots. Evaluate it again to see if the score went up.

### Version History
Every evaluation is saved with a version number and a time. You can load any old version back into the editor

### Compare
Pick any two prompt versions from history and run a head-to-head AI comparison:
- Winner + margin (slight / moderate / clear)
- Each prompt's distinct strategic advantage
- Concrete next-step recommendation

---

## Supported Task Types

| Task | Description |
|------|-------------|
| Summarization | Condensing and extracting key information |
| Classification | Labeling, categorizing, routing |
| Q&A / Retrieval | Answering questions from context (RAG) |
| Content Generation | Writing, drafting, creative tasks |
| Data Extraction | Structured output, parsing, schema filling |
| Reasoning / CoT | Multi-step logic, chain-of-thought workflows |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Tailwind-compatible CSS |
| AI Engine | Claude claude-sonnet-4 via Anthropic API |
| Fonts | DM Sans + JetBrains Mono |
| State | React `useState` / `useRef` (no external state lib) |
| API | `fetch` → `api.anthropic.com/v1/messages` |

---

## Getting Started

### Prerequisites
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)

### Installation

```bash
git clone https://github.com/sarahsair25/prompt-eval-system.git
cd prompt-eval-system
npm install
```

### Configuration

The app calls the Anthropic API directly from the client. To run locally, configure your API key via your preferred method (environment variable, `.env` file, or proxy server):

```bash
# .env.local
VITE_ANTHROPIC_API_KEY=sk-ant-...
```

> **Note:** For production deployments, route API calls through a backend proxy to keep your key secure.

### Run

```bash
npm run dev
```

Open `http://localhost:5173` and start evaluating.

---

## Evaluation Dimensions — Explained

| Dimension | What It Measures |
|-----------|-----------------|
| **Clarity** | How unambiguous the instructions are. Vague prompts score low here. |
| **Specificity** | How precisely the task, format, and constraints are defined. |
| **Robustness** | Resilience to edge cases, off-topic inputs, and adversarial users. |
| **Efficiency** | Token economy — no fluff, no redundancy, no unnecessary preamble. |
| **Alignment** | How well the prompt matches the stated task type and expected output. |

---

## Why I Built This

I specialize in building **production LLM systems** — not just prototypes. One of the biggest gaps I see in AI teams is the lack of systematic prompt evaluation. Prompts get written, tweaked, and deployed without any structured assessment of quality or risk.

This tool applies the same engineering discipline I use in production systems: **measure first, optimize second.**

It's also a demonstration of what's possible when you treat the Anthropic API as a reasoning engine, not just a text generator — using Claude to evaluate Claude, refine prompts, and provide structured comparative analysis.


---

## Roadmap

- [ ] Export evaluations as JSON / CSV
- [ ] Batch evaluation mode (evaluate multiple prompts at once)
- [ ] Team mode with shared history (Supabase backend)
- [ ] LangSmith / LangFuse integration for production tracing
- [ ] Custom evaluation rubrics per organization
- [ ] Multi-model comparison (GPT-4o vs Claude vs Gemini)

---

## About the Author

I'm a **Generative AI Engineer** with 10+ years in IT infrastructure and systems engineering. I specialize in building production-ready LLM systems — RAG pipelines, prompt systems, model evaluation frameworks, and AI-powered applications in Python.

I build systems that work for real users at scale, not just in notebooks.

**Open to:** Generative AI Engineering · AI/ML Engineering · Prompt Engineering · Applied AI roles



---

## License

MIT — use it, fork it, build on it.
