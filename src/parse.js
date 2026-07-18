import { DOMAIN_LIST, LEVELS, FOCUS, SOURCES } from "./data.js";

/* Known tech vocabulary. Left side is what we look for, right side is the label. */
const TAG_VOCAB = [
  ["openvla", "OpenVLA"], ["open-vla", "OpenVLA"], ["octo", "Octo"], ["rt-2", "RT-2"], ["rt2", "RT-2"],
  ["lerobot", "LeRobot"], ["libero", "LIBERO"], ["simpler", "SimplerEnv"], ["simplerenv", "SimplerEnv"],
  ["diffusion polic", "Diffusion"], ["diffusion", "Diffusion"], ["flow matching", "Flow Matching"],
  ["action chunk", "ACT"], [" act ", "ACT"], ["pi0", "Flow Matching"], ["π0", "Flow Matching"],
  ["clip", "CLIP"], ["siglip", "SigLIP"], ["dinov2", "DINOv2"], ["paligemma", "PaliGemma"],
  ["llava", "LLaVA"], ["blip", "BLIP-2"], ["flamingo", "Flamingo"], ["qwen", "Qwen"], ["vit", "ViT"],
  ["transformer", "Transformers"], ["attention", "Transformers"], ["mamba", "Mamba"],
  ["rope", "RoPE"], ["rotary", "RoPE"], ["mixture-of-expert", "MoE"], ["mixture of expert", "MoE"], ["moe", "MoE"],
  ["lora", "LoRA"], ["qlora", "LoRA"], ["quantiz", "Quantization"], ["gptq", "Quantization"], ["awq", "Quantization"],
  ["rlhf", "RLHF"], ["human feedback", "RLHF"], ["dpo", "DPO"], ["preference optim", "DPO"],
  ["grpo", "GRPO"], ["ppo", "RLHF"],
  ["vllm", "vLLM"], ["pagedattention", "vLLM"], ["flashattention", "FlashAttention"], ["flash attention", "FlashAttention"],
  ["cuda", "CUDA"], ["triton", "Triton"], ["kernel", "CUDA"], ["megatron", "Megatron"],
  ["fsdp", "FSDP"], ["zero", "FSDP"], ["deepspeed", "FSDP"],
  ["retrieval", "RAG"], ["rag", "RAG"], ["agent", "Agents"], ["tool use", "Agents"],
  ["sparse autoencoder", "SAE"], ["interpretab", "SAE"],
  ["pytorch", "PyTorch"], ["jax", "JAX"],
];

/* Domain inference: ordered, first match wins. */
const DOMAIN_RULES = [
  [/vision.language.action|\bvla\b|robot polic|manipulat|openvla|\brt-?2\b|\bocto\b|teleoper|gripper|embodiment/i, "VLA & Robot Learning"],
  [/simulat|benchmark.*robot|robot.*benchmark|libero|simpler|sim-to-real|sim2real|lerobot/i, "Embodied AI / Sim"],
  [/vision.language model|\bvlm\b|image encoder|clip|siglip|multimodal|visual instruct|image.text/i, "Vision-Language Models"],
  [/rlhf|preference|dpo|grpo|instruction tun|fine-?tun|post-?train|reward model|lora|distill|reasoning/i, "LLM Post-Training"],
  [/serving|inference|throughput|latency|kv.cache|speculative|batching|vllm/i, "Inference & Serving"],
  [/quantiz|kernel|cuda|triton|flashattention|flash attention|fp8|int4|memory.efficient/i, "Quantization & Kernels"],
  [/\bagent|tool use|planning|react|chain.of.thought|orchestrat/i, "Agents & Tool Use"],
  [/retrieval|\brag\b|embedding|vector search|rerank/i, "Retrieval / RAG"],
  [/interpretab|sparse autoencoder|probing|eval|benchmark|monosemantic|circuit/i, "Evals & Interpretability"],
  [/pretrain|scaling law|corpus|tokenizer|architecture|mixture.of.experts|transformer|parallelism/i, "LLM Pretraining"],
];

const ARXIV_RE = /(?:arxiv\.org\/(?:abs|pdf)\/|arxiv[:\s]*)?(\d{4}\.\d{4,5})(?:v\d+)?/i;

export function extractArxivId(text) {
  if (!text) return null;
  const m = String(text).match(ARXIV_RE);
  return m ? m[1] : null;
}

export function looksLikeBareArxiv(text) {
  const t = String(text || "").trim();
  if (t.length > 120) return null;
  if (!/arxiv|^\d{4}\.\d{4,5}$/i.test(t)) return null;
  return extractArxivId(t);
}

export function inferTags(text, max = 4) {
  const t = " " + String(text || "").toLowerCase() + " ";
  const out = [];
  for (const [needle, label] of TAG_VOCAB) {
    if (t.includes(needle) && !out.includes(label)) out.push(label);
    if (out.length >= max) break;
  }
  return out.length ? out : ["Transformers"];
}

export function inferDomain(text) {
  const t = String(text || "");
  for (const [re, domain] of DOMAIN_RULES) if (re.test(t)) return domain;
  return "LLM Pretraining";
}

export function inferLevel(text) {
  const t = String(text || "").toLowerCase();
  if (/introduction|beginner|primer|explained|getting started|guide to|tutorial|what is/.test(t)) return "Beginner";
  if (/kernel|cuda|theorem|proof|derivation|state.space|quantiz|parallelism|flow matching/.test(t)) return "Advanced";
  return "Intermediate";
}

export function inferFocus(text) {
  const t = String(text || "").toLowerCase();
  return /production|serving|deploy|latency|throughput|release|library|toolkit|engineering/.test(t)
    ? "Production" : "Research";
}

export function estimateRead(summary) {
  const words = String(summary || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(6, Math.min(20, Math.round(words / 12) + 6));
}

/* Match a free-text source name against known sources, else return it as-is. */
export function matchSource(name) {
  if (!name) return null;
  const n = name.trim().toLowerCase();
  const keys = Object.keys(SOURCES);
  const exact = keys.find((k) => k.toLowerCase() === n);
  if (exact) return exact;
  const partial = keys.find((k) => k.toLowerCase().includes(n) || n.includes(k.toLowerCase()));
  return partial || name.trim();
}

const FIELD_ALIASES = {
  title: "title", name: "title", paper: "title",
  source: "src", company: "src", lab: "src", org: "src", venue: "src",
  author: "author", authors: "author", by: "author",
  date: "date", published: "date", year: "date",
  domain: "domain", category: "domain", topic: "domain",
  tags: "tags", tag: "tags", keywords: "tags",
  level: "level", difficulty: "level",
  focus: "focus", type: "focus",
  url: "url", link: "url", href: "url",
  summary: "summary", abstract: "summary", description: "summary", notes: "summary",
  takeaways: "takeaways", takeaway: "takeaways", keypoints: "takeaways", points: "takeaways",
  read: "read", time: "read",
};

/*
  Accepts three input styles and always returns a complete entry:
   1. Labeled lines   -> "Title: X" / "Tags: a, b" / "Takeaways:" + "- item"
   2. Pipe shorthand  -> "Title | Source | https://url"
   3. Loose text      -> first line is the title, a URL anywhere, rest is summary
  Anything omitted gets inferred from the text.
*/
export function parseText(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;

  const fields = {};
  const warnings = [];
  const leftover = [];
  let takeawayMode = false;
  const takeaways = [];

  const lines = text.split(/\r?\n/);
  // Only a recognised field name counts as a label, so "RoboCat: a robot agent" stays a title.
  const labelKey = (l) => {
    const m = l.match(/^\s*([A-Za-z ]{2,12})\s*:\s*(.*)$/);
    if (!m) return null;
    return FIELD_ALIASES[m[1].trim().toLowerCase().replace(/\s+/g, "")] || null;
  };
  const hasLabels = lines.some((l) => labelKey(l) && !/^https?:/i.test(l.trim()));

  if (hasLabels) {
    for (const line of lines) {
      const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
      if (takeawayMode && bullet) { takeaways.push(bullet[1].trim()); continue; }

      const m = line.match(/^\s*([A-Za-z ]{2,12})\s*:\s*(.*)$/);
      if (m && !/^https?$/i.test(m[1].trim())) {
        const key = FIELD_ALIASES[m[1].trim().toLowerCase().replace(/\s+/g, "")];
        const val = m[2].trim();
        if (key) {
          takeawayMode = key === "takeaways";
          if (key === "takeaways") { if (val) takeaways.push(val); }
          else fields[key] = val;
          continue;
        }
      }
      takeawayMode = false;
      if (line.trim()) leftover.push(line.trim());
    }
  } else if (text.includes("|") && lines.length <= 3) {
    const parts = lines[0].split("|").map((s) => s.trim()).filter(Boolean);
    fields.title = parts[0];
    for (const p of parts.slice(1)) {
      if (/^https?:\/\//i.test(p)) fields.url = p;
      else if (!fields.src) fields.src = p;
    }
    if (lines.length > 1) leftover.push(...lines.slice(1).map((l) => l.trim()).filter(Boolean));
  } else {
    fields.title = lines[0].replace(/^#+\s*/, "").trim();
    leftover.push(...lines.slice(1).map((l) => l.trim()).filter(Boolean));
  }

  // A URL sitting anywhere in the text wins if none was labeled.
  if (!fields.url) {
    const um = text.match(/https?:\/\/[^\s<>")]+/);
    if (um) fields.url = um[0];
  }
  // A bare arXiv id becomes a proper link.
  if (!fields.url) {
    const aid = extractArxivId(text);
    if (aid) fields.url = `https://arxiv.org/abs/${aid}`;
  }

  if (!fields.summary && leftover.length) {
    fields.summary = leftover.filter((l) => !/^https?:\/\//i.test(l)).join(" ").trim();
  }
  if (!fields.title) { fields.title = (fields.summary || text).slice(0, 90); warnings.push("Title guessed from the text"); }
  if (!fields.url) warnings.push("No link found, the Read original button will be hidden");

  const blob = [fields.title, fields.summary, (fields.tags || ""), fields.domain].join(" ");

  // Tags: split a labeled list, else infer.
  let tags;
  if (fields.tags) {
    tags = String(fields.tags).split(/[,;/]+/).map((s) => s.trim().replace(/^#/, "")).filter(Boolean).slice(0, 5);
  } else { tags = inferTags(blob); warnings.push("Tags inferred"); }

  // Domain: accept a close match to a known domain, else infer.
  let domain = null;
  if (fields.domain) {
    const want = fields.domain.toLowerCase();
    domain = DOMAIN_LIST.find((d) => d.toLowerCase() === want)
      || DOMAIN_LIST.find((d) => d.toLowerCase().includes(want) || want.includes(d.toLowerCase().split(" ")[0]));
  }
  if (!domain) { domain = inferDomain(blob); if (fields.domain) warnings.push(`Domain "${fields.domain}" not recognised, used ${domain}`); }

  const cap = (v, list, fallback) => list.find((x) => x.toLowerCase() === String(v || "").toLowerCase()) || fallback;

  let date = fields.date || "";
  if (/^\d{4}$/.test(date)) date = `${date}-01-01`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const d = date ? new Date(date) : null;
    date = d && !isNaN(d) ? d.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
  }

  const summary = fields.summary || "No summary yet. Open the entry to add one.";

  return {
    entry: {
      title: fields.title.trim(),
      src: matchSource(fields.src) || "Community",
      author: fields.author || "Unknown",
      date,
      read: fields.read ? parseInt(fields.read, 10) || estimateRead(summary) : estimateRead(summary),
      domain,
      tags,
      level: cap(fields.level, LEVELS, inferLevel(blob)),
      focus: cap(fields.focus, FOCUS, inferFocus(blob)),
      pop: 60,
      url: fields.url || "",
      summary,
      takeaways: takeaways.length ? takeaways.slice(0, 5) : [],
    },
    warnings,
  };
}

/* Turn an arXiv Atom response into an entry. */
export function parseArxivAtom(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  const entry = doc.querySelector("entry");
  if (!entry) return null;
  const pick = (sel) => entry.querySelector(sel)?.textContent?.trim() || "";
  const title = pick("title").replace(/\s+/g, " ");
  if (!title) return null;
  const abstract = pick("summary").replace(/\s+/g, " ");
  const authors = [...entry.querySelectorAll("author name")].map((n) => n.textContent.trim());
  const idUrl = pick("id");
  const aid = extractArxivId(idUrl) || "";
  const date = pick("published").slice(0, 10);
  // Keep the stored summary short; the abstract is the source's text, not ours to republish in full.
  const brief = abstract.length > 320 ? abstract.slice(0, 317).replace(/\s+\S*$/, "") + "…" : abstract;
  const blob = title + " " + abstract;
  return {
    entry: {
      title,
      src: "Community",
      author: authors.length ? authors[0] + (authors.length > 1 ? " et al." : "") : "Unknown",
      date: date || new Date().toISOString().slice(0, 10),
      read: estimateRead(abstract),
      domain: inferDomain(blob),
      tags: inferTags(blob),
      level: inferLevel(blob),
      focus: inferFocus(blob),
      pop: 60,
      url: aid ? `https://arxiv.org/abs/${aid}` : idUrl,
      summary: brief,
      takeaways: [],
    },
    warnings: ["Metadata pulled from arXiv. Domain, tags, and level were inferred, edit if needed."],
  };
}
