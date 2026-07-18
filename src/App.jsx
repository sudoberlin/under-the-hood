import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  Search, Bookmark, BookmarkCheck, X, ArrowUpRight, Clock, Flame, SlidersHorizontal,
  Sparkles, ChevronRight, Hash, Building2, Layers, Sun, Moon, BookOpen, FlaskConical,
  Wrench, Check, Plus, Pencil, Trash2, Download, Upload, RotateCcw, AlertTriangle, Link2,
} from "lucide-react";
import { SOURCES, SEED, DOMAIN_LIST, LEVELS, FOCUS } from "./data.js";
import { parseText, parseArxivAtom, extractArxivId } from "./parse.js";

/* ----------------------------- theme ----------------------------- */
const palette = (dark) => dark ? {
  bg:"#0E1116", surface:"#161B22", surface2:"#1C232C", border:"#2A323C",
  ink:"#E6E9EE", muted:"#9AA4B2", faint:"#67717F",
  accent:"#6FA0E6", accentSoft:"rgba(111,160,230,0.13)",
  amber:"#E0A94B", amberSoft:"rgba(224,169,75,0.14)",
  danger:"#E0645B", overlay:"rgba(6,9,13,0.66)",
} : {
  bg:"#F5F7FA", surface:"#FFFFFF", surface2:"#F0F3F7", border:"#E1E6EC",
  ink:"#161A20", muted:"#586170", faint:"#909AA8",
  accent:"#2F5FA6", accentSoft:"#EAF1FB",
  amber:"#B5791E", amberSoft:"#FBF1DE",
  danger:"#C0392B", overlay:"rgba(20,28,40,0.45)",
};
const DISPLAY = "'Space Grotesk', ui-sans-serif, system-ui, sans-serif";
const BODY = "'Inter', ui-sans-serif, system-ui, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace";

/* --------------------------- persistence -------------------------- */
const load = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
};
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

const fmtDate = (s) => {
  const d = new Date(s + "T00:00:00");
  return isNaN(d) ? s : d.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });
};
const nsOf = (src) => SOURCES[src]?.ns || src.toLowerCase().replace(/\s+/g, ".");

/* Serialize an entry back into the editable text format. */
function toText(e) {
  return [
    `Title: ${e.title}`,
    `Source: ${e.src}`,
    `Author: ${e.author}`,
    `Date: ${e.date}`,
    `Domain: ${e.domain}`,
    `Tags: ${e.tags.join(", ")}`,
    `Level: ${e.level}`,
    `Focus: ${e.focus}`,
    `URL: ${e.url}`,
    `Summary: ${e.summary}`,
    e.takeaways.length ? "Takeaways:\n" + e.takeaways.map((t) => `- ${t}`).join("\n") : "",
  ].filter(Boolean).join("\n");
}

/* ------------------------------ atoms ----------------------------- */
function Pill({ active, onClick, children, c, count }) {
  return (
    <button onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition"
      style={{ fontFamily: MONO, border:`1px solid ${active ? c.accent : c.border}`,
        background: active ? c.accentSoft : "transparent", color: active ? c.accent : c.muted }}>
      {children}{count != null && <span style={{ color: active ? c.accent : c.faint }}>{count}</span>}
    </button>
  );
}
function Facet({ title, icon, children, c }) {
  return (
    <div className="mb-6">
      <div className="mb-2.5 flex items-center gap-2">
        <span style={{ color: c.faint }}>{icon}</span>
        <h3 className="text-xs uppercase" style={{ fontFamily: MONO, color: c.faint, letterSpacing:"0.08em" }}>{title}</h3>
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
function Btn({ children, onClick, c, tone = "ghost", size = "md", ...rest }) {
  const tones = {
    solid:{ background:c.accent, color:"#fff", border:`1px solid ${c.accent}` },
    ghost:{ background:"transparent", color:c.muted, border:`1px solid ${c.border}` },
    danger:{ background:"transparent", color:c.danger, border:`1px solid ${c.border}` },
  };
  const pad = size === "sm" ? "px-2.5 py-1" : "px-3 py-2";
  return (
    <button onClick={onClick} {...rest}
      className={`inline-flex items-center gap-1.5 rounded-lg ${pad} text-xs transition disabled:opacity-40`}
      style={{ fontFamily: MONO, ...tones[tone] }}>{children}</button>
  );
}

/* ------------------------------- app ------------------------------ */
export default function App() {
  const [dark, setDark] = useState(() => load("uth.theme", true));
  const [custom, setCustom] = useState(() => load("uth.custom", []));
  const [hidden, setHidden] = useState(() => load("uth.hidden", []));
  const [savedIds, setSavedIds] = useState(() => load("uth.saved", []));

  const [query, setQuery] = useState("");
  const [srcs, setSrcs] = useState([]);
  const [domains, setDomains] = useState([]);
  const [tags, setTags] = useState([]);
  const [levels, setLevels] = useState([]);
  const [focus, setFocus] = useState([]);
  const [sort, setSort] = useState("latest");
  const [savedOnly, setSavedOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [composer, setComposer] = useState(null); // null | {mode:'add'} | {mode:'edit', entry}
  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);
  const c = palette(dark);

  useEffect(() => save("uth.theme", dark), [dark]);
  useEffect(() => save("uth.custom", custom), [custom]);
  useEffect(() => save("uth.hidden", hidden), [hidden]);
  useEffect(() => save("uth.saved", savedIds), [savedIds]);

  useEffect(() => {
    if (document.getElementById("uth-fonts")) return;
    const l = document.createElement("link");
    l.id = "uth-fonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap";
    document.head.appendChild(l);
    const s = document.createElement("style");
    s.textContent = "@media (prefers-reduced-motion: reduce){*{transition:none!important}}";
    document.head.appendChild(s);
  }, []);

  const flash = useCallback((msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); }, []);

  const all = useMemo(
    () => [...custom, ...SEED].filter((a) => !hidden.includes(a.id)),
    [custom, hidden]
  );

  const toggle = (v, list, set) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const toggleSave = (id) => setSavedIds((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  const anyFilter = query || srcs.length || domains.length || tags.length || levels.length || focus.length || savedOnly;
  const clearAll = () => { setQuery(""); setSrcs([]); setDomains([]); setTags([]); setLevels([]); setFocus([]); setSavedOnly(false); };

  const srcCounts = useMemo(() => {
    const m = {}; all.forEach((a) => (m[a.src] = (m[a.src] || 0) + 1)); return m;
  }, [all]);
  const allTags = useMemo(
    () => [...new Set(all.flatMap((a) => a.tags))].sort((a, b) => a.localeCompare(b)),
    [all]
  );
  const domainsPresent = useMemo(() => {
    const s = new Set(all.map((a) => a.domain));
    return [...DOMAIN_LIST.filter((d) => s.has(d)), ...[...s].filter((d) => !DOMAIN_LIST.includes(d))];
  }, [all]);
  const trending = useMemo(() => {
    const m = {}; all.forEach((a) => a.tags.forEach((t) => (m[t] = (m[t] || 0) + 1)));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 9).map((x) => x[0]);
  }, [all]);

  const results = useMemo(() => {
    let r = all.filter((a) => {
      if (savedOnly && !savedIds.includes(a.id)) return false;
      if (srcs.length && !srcs.includes(a.src)) return false;
      if (domains.length && !domains.includes(a.domain)) return false;
      if (levels.length && !levels.includes(a.level)) return false;
      if (focus.length && !focus.includes(a.focus)) return false;
      if (tags.length && !tags.every((t) => a.tags.includes(t))) return false;
      if (query) {
        const q = query.toLowerCase();
        const hay = `${a.title} ${a.src} ${a.author} ${a.domain} ${a.tags.join(" ")} ${a.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return r.sort((a, b) =>
      sort === "latest" ? new Date(b.date) - new Date(a.date)
      : sort === "read" ? a.read - b.read
      : b.pop - a.pop);
  }, [all, query, srcs, domains, tags, levels, focus, sort, savedOnly, savedIds]);

  const related = (a) => all
    .filter((x) => x.id !== a.id && (x.src === a.src || x.domain === a.domain || x.tags.some((t) => a.tags.includes(t))))
    .sort((x, y) => y.pop - x.pop).slice(0, 4);

  /* ------- entry mutations ------- */
  const saveEntry = (entry, mode, originalId) => {
    if (mode === "edit") {
      if (String(originalId).startsWith("s")) {
        // Editing a seed: hide the original, store the edited copy.
        setHidden((h) => [...new Set([...h, originalId])]);
        setCustom((p) => [{ ...entry, id: `c${Date.now()}` }, ...p]);
      } else {
        setCustom((p) => p.map((x) => (x.id === originalId ? { ...entry, id: originalId } : x)));
      }
      flash("Entry updated");
    } else {
      setCustom((p) => [{ ...entry, id: `c${Date.now()}` }, ...p]);
      flash("Entry added");
    }
    setComposer(null); setSelected(null);
  };
  const removeEntry = (a) => {
    if (String(a.id).startsWith("s")) setHidden((h) => [...new Set([...h, a.id])]);
    else setCustom((p) => p.filter((x) => x.id !== a.id));
    setSavedIds((p) => p.filter((x) => x !== a.id));
    setSelected(null);
    flash("Removed. Use Restore to bring hidden entries back.");
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ custom, hidden, savedIds }, null, 2)], { type:"application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "under-the-hood-library.json";
    a.click(); URL.revokeObjectURL(a.href);
  };
  const importJson = (file) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (Array.isArray(d.custom)) setCustom(d.custom);
        if (Array.isArray(d.hidden)) setHidden(d.hidden);
        if (Array.isArray(d.savedIds)) setSavedIds(d.savedIds);
        flash("Library imported");
      } catch { flash("That file could not be read"); }
    };
    r.readAsText(file);
  };

  const rail = {
    c, srcCounts, allTags, domainsPresent, srcs, setSrcs, domains, setDomains,
    tags, setTags, levels, setLevels, focus, setFocus, toggle, anyFilter, clearAll,
  };

  return (
    <div style={{ background:c.bg, color:c.ink, fontFamily:BODY, minHeight:"100vh" }}>
      {/* header */}
      <header className="sticky top-0 z-30"
        style={{ background: dark ? "rgba(14,17,22,0.88)" : "rgba(245,247,250,0.88)",
          backdropFilter:"blur(10px)", borderBottom:`1px solid ${c.border}` }}>
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-md" style={{ background:c.accent }}>
              <Layers size={17} color="#fff" />
            </div>
            <div className="leading-none">
              <div style={{ fontFamily:DISPLAY, fontWeight:700, fontSize:15 }}>Under the Hood</div>
              <div style={{ fontFamily:MONO, fontSize:10, color:c.faint }}>
                {all.length} entries · LLM · VLM · robotics
              </div>
            </div>
          </div>

          <div className="relative ml-auto hidden flex-1 max-w-sm md:block">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color:c.faint }} />
            <input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, labs, tags…"
              className="w-full rounded-lg py-2 pl-9 pr-3 text-sm outline-none"
              style={{ background:c.surface2, border:`1px solid ${c.border}`, color:c.ink }} />
          </div>

          <Btn c={c} tone="solid" onClick={() => setComposer({ mode:"add" })}><Plus size={14} /> Add</Btn>
          <button onClick={() => setSavedOnly((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2"
            style={{ border:`1px solid ${savedOnly ? c.amber : c.border}`, fontFamily:MONO, fontSize:12,
              background: savedOnly ? c.amberSoft : "transparent", color: savedOnly ? c.amber : c.muted }}>
            <Bookmark size={14} /> {savedIds.length}
          </button>
          <button onClick={() => setDark((d) => !d)} aria-label="Toggle theme"
            className="grid h-9 w-9 place-items-center rounded-lg"
            style={{ border:`1px solid ${c.border}`, color:c.muted }}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
        <div className="px-4 pb-3 md:hidden">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color:c.faint }} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…"
              className="w-full rounded-lg py-2 pl-9 pr-3 text-sm outline-none"
              style={{ background:c.surface2, border:`1px solid ${c.border}`, color:c.ink }} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-8 px-4 py-6 sm:px-6">
        <aside className="hidden w-60 shrink-0 lg:block">
          <FilterRail {...rail} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Btn c={c} size="sm" onClick={exportJson}><Download size={12} /> Export</Btn>
            <Btn c={c} size="sm" onClick={() => fileRef.current?.click()}><Upload size={12} /> Import</Btn>
            {hidden.length > 0 && (
              <Btn c={c} size="sm" onClick={() => { setHidden([]); flash("Hidden entries restored"); }}>
                <RotateCcw size={12} /> Restore {hidden.length}
              </Btn>
            )}
          </div>
          <input ref={fileRef} type="file" accept="application/json" className="hidden"
            onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs" style={{ fontFamily:MONO, color:c.faint }}>
              <Flame size={13} style={{ color:c.amber }} /> trending
            </span>
            {trending.map((t) => (
              <Pill key={t} c={c} active={tags.includes(t)} onClick={() => toggle(t, tags, setTags)}>
                <Hash size={11} /> {t}
              </Pill>
            ))}
          </div>

          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="text-sm" style={{ color:c.muted }}>
              <span style={{ fontFamily:MONO, color:c.ink }}>{results.length}</span>{" "}
              {savedOnly ? "saved" : "matching"} entr{results.length === 1 ? "y" : "ies"}
            </div>
            <div className="flex items-center gap-2">
              <Btn c={c} size="sm" onClick={() => setFiltersOpen(true)} className="lg:hidden">
                <SlidersHorizontal size={13} /> Filters
              </Btn>
              <div className="flex rounded-lg p-0.5" style={{ border:`1px solid ${c.border}` }}>
                {[["latest","Latest"],["read","Quickest"],["pop","Popular"]].map(([k, label]) => (
                  <button key={k} onClick={() => setSort(k)} className="rounded-md px-2.5 py-1 text-xs"
                    style={{ fontFamily:MONO, background: sort===k ? c.accentSoft : "transparent",
                      color: sort===k ? c.accent : c.muted }}>{label}</button>
                ))}
              </div>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="rounded-2xl py-16 text-center" style={{ border:`1px dashed ${c.border}` }}>
              <p style={{ fontFamily:DISPLAY, fontWeight:600 }}>Nothing here yet</p>
              <p className="mt-1 text-sm" style={{ color:c.muted }}>
                {savedOnly ? "No saved entries in this view." : "Loosen a filter, or add an entry of your own."}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {anyFilter && <Btn c={c} tone="solid" onClick={clearAll}>Clear filters</Btn>}
                <Btn c={c} onClick={() => setComposer({ mode:"add" })}><Plus size={13} /> Add entry</Btn>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {results.map((a) => (
                <Card key={a.id} a={a} c={c} saved={savedIds.includes(a.id)}
                  onSave={toggleSave} onOpen={setSelected} onTag={(t) => toggle(t, tags, setTags)} />
              ))}
            </div>
          )}
        </main>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" style={{ background:c.overlay }} onClick={() => setFiltersOpen(false)}>
          <div className="absolute right-0 top-0 h-full w-80 max-w-[85%] overflow-y-auto p-5"
            style={{ background:c.bg, borderLeft:`1px solid ${c.border}` }} onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <span style={{ fontFamily:DISPLAY, fontWeight:600 }}>Filters</span>
              <button onClick={() => setFiltersOpen(false)} style={{ color:c.muted }}><X size={18} /></button>
            </div>
            <FilterRail {...rail} />
          </div>
        </div>
      )}

      {selected && (
        <Detail a={selected} c={c} saved={savedIds.includes(selected.id)} onSave={toggleSave}
          related={related(selected)} onOpen={setSelected} onClose={() => setSelected(null)}
          onTag={(t) => { toggle(t, tags, setTags); setSelected(null); }}
          onEdit={() => setComposer({ mode:"edit", entry: selected })}
          onDelete={() => removeEntry(selected)} />
      )}

      {composer && (
        <Composer c={c} mode={composer.mode} entry={composer.entry}
          onClose={() => setComposer(null)} onSave={saveEntry} flash={flash} />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-lg px-4 py-2 text-sm shadow-lg"
          style={{ background:c.surface, border:`1px solid ${c.border}`, color:c.ink, fontFamily:MONO, fontSize:12 }}>
          {toast}
        </div>
      )}

      <footer className="mx-auto max-w-6xl px-4 pb-10 pt-2 sm:px-6">
        <p className="text-xs" style={{ color:c.faint, fontFamily:MONO }}>
          Summaries are editorial notes, not quotations. Links go to the original paper or post.
          Your additions live in this browser only, use Export to keep a copy.
        </p>
      </footer>
    </div>
  );
}

/* --------------------------- filter rail -------------------------- */
function FilterRail({ c, srcCounts, allTags, domainsPresent, srcs, setSrcs, domains, setDomains,
  tags, setTags, levels, setLevels, focus, setFocus, toggle, anyFilter, clearAll }) {
  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <span className="uppercase" style={{ fontFamily:MONO, fontSize:11, color:c.faint, letterSpacing:"0.08em" }}>Refine</span>
        {anyFilter && <button onClick={clearAll} className="text-xs" style={{ color:c.accent, fontFamily:MONO }}>clear all</button>}
      </div>
      <Facet title="Focus" icon={<FlaskConical size={13} />} c={c}>
        {FOCUS.map((f) => (
          <Pill key={f} c={c} active={focus.includes(f)} onClick={() => toggle(f, focus, setFocus)}>
            {f === "Research" ? <FlaskConical size={11} /> : <Wrench size={11} />} {f}
          </Pill>
        ))}
      </Facet>
      <Facet title="Level" icon={<BookOpen size={13} />} c={c}>
        {LEVELS.map((l) => <Pill key={l} c={c} active={levels.includes(l)} onClick={() => toggle(l, levels, setLevels)}>{l}</Pill>)}
      </Facet>
      <Facet title="Domain" icon={<Layers size={13} />} c={c}>
        {domainsPresent.map((d) => <Pill key={d} c={c} active={domains.includes(d)} onClick={() => toggle(d, domains, setDomains)}>{d}</Pill>)}
      </Facet>
      <Facet title="Source" icon={<Building2 size={13} />} c={c}>
        {Object.keys(srcCounts).sort().map((s) => (
          <Pill key={s} c={c} active={srcs.includes(s)} count={srcCounts[s]} onClick={() => toggle(s, srcs, setSrcs)}>{s}</Pill>
        ))}
      </Facet>
      <Facet title="Tech" icon={<Hash size={13} />} c={c}>
        {allTags.map((t) => <Pill key={t} c={c} active={tags.includes(t)} onClick={() => toggle(t, tags, setTags)}>{t}</Pill>)}
      </Facet>
    </div>
  );
}

/* ------------------------------ card ------------------------------ */
function Card({ a, c, saved, onSave, onOpen, onTag }) {
  const [hover, setHover] = useState(false);
  const mine = String(a.id).startsWith("c");
  return (
    <article onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      className="rounded-xl p-4 transition sm:p-5"
      style={{ background:c.surface, border:`1px solid ${hover ? c.accent : c.border}`,
        transform: hover ? "translateY(-1px)" : "none" }}>
      <div className="mb-2 flex flex-wrap items-center gap-2.5">
        <span style={{ fontFamily:MONO, fontSize:12, color:c.accent }}>{nsOf(a.src)}</span>
        <span style={{ color:c.faint }}>·</span>
        <span style={{ fontFamily:MONO, fontSize:12, color:c.faint }}>{fmtDate(a.date)}</span>
        {mine && <span className="rounded px-1.5 py-0.5" style={{ fontFamily:MONO, fontSize:10, background:c.amberSoft, color:c.amber }}>yours</span>}
        <button onClick={() => onSave(a.id)} className="ml-auto" style={{ color: saved ? c.amber : c.faint }}
          aria-label={saved ? "Remove bookmark" : "Save"}>
          {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
        </button>
      </div>
      <button onClick={() => onOpen(a)} className="block w-full text-left">
        <h3 className="mb-1.5 transition"
          style={{ fontFamily:DISPLAY, fontWeight:600, fontSize:17, lineHeight:1.3, color: hover ? c.accent : c.ink }}>
          {a.title}
        </h3>
        <p className="mb-3 text-sm" style={{ color:c.muted, display:"-webkit-box",
          WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{a.summary}</p>
      </button>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="rounded-md px-2 py-0.5 text-xs" style={{ background:c.surface2, color:c.muted, fontFamily:MONO }}>{a.domain}</span>
        {a.tags.map((t) => (
          <button key={t} onClick={() => onTag(t)} className="text-xs hover:underline" style={{ fontFamily:MONO, color:c.faint }}>#{t}</button>
        ))}
        <span className="ml-auto inline-flex items-center gap-1 text-xs" style={{ fontFamily:MONO, color:c.faint }}>
          <Clock size={12} /> {a.read} min · {a.level}
        </span>
      </div>
    </article>
  );
}

/* ----------------------------- detail ----------------------------- */
function Detail({ a, c, saved, onSave, related, onOpen, onClose, onTag, onEdit, onDelete }) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50" style={{ background:c.overlay }} onClick={onClose}>
      <div className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col overflow-y-auto"
        style={{ background:c.bg, borderLeft:`1px solid ${c.border}` }} onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3"
          style={{ background:c.bg, borderBottom:`1px solid ${c.border}` }}>
          <span style={{ fontFamily:MONO, fontSize:13, color:c.accent }}>{nsOf(a.src)}</span>
          <div className="flex items-center gap-1.5">
            <Btn c={c} size="sm" onClick={onEdit}><Pencil size={12} /> Edit</Btn>
            {confirm
              ? <Btn c={c} size="sm" tone="danger" onClick={onDelete}><AlertTriangle size={12} /> Confirm</Btn>
              : <Btn c={c} size="sm" tone="danger" onClick={() => setConfirm(true)}><Trash2 size={12} /></Btn>}
            <button onClick={() => onSave(a.id)} className="grid h-8 w-8 place-items-center rounded-lg"
              style={{ color: saved ? c.amber : c.muted }}>{saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}</button>
            <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg" style={{ color:c.muted }}><X size={17} /></button>
          </div>
        </div>

        <div className="px-5 py-6 sm:px-7">
          <h1 className="mb-3" style={{ fontFamily:DISPLAY, fontWeight:700, fontSize:25, lineHeight:1.2 }}>{a.title}</h1>
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ fontFamily:MONO, color:c.faint }}>
            <span>{a.author}</span><span>{fmtDate(a.date)}</span>
            <span className="inline-flex items-center gap-1"><Clock size={12} /> {a.read} min</span>
            <span style={{ color:c.accent }}>{a.level}</span>
          </div>
          <div className="mb-5 flex flex-wrap gap-1.5">
            <span className="rounded-md px-2 py-0.5 text-xs" style={{ background:c.accentSoft, color:c.accent, fontFamily:MONO }}>{a.domain}</span>
            <span className="rounded-md px-2 py-0.5 text-xs" style={{ background:c.surface2, color:c.muted, fontFamily:MONO }}>{a.focus}</span>
            {a.tags.map((t) => (
              <button key={t} onClick={() => onTag(t)} className="rounded-md px-2 py-0.5 text-xs"
                style={{ border:`1px solid ${c.border}`, color:c.muted, fontFamily:MONO }}>#{t}</button>
            ))}
          </div>

          <div className="mb-6 rounded-xl p-4" style={{ background:c.surface, border:`1px solid ${c.border}` }}>
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs" style={{ fontFamily:MONO, color:c.accent }}>
              <Sparkles size={13} /> Summary
            </div>
            <p className="text-sm" style={{ lineHeight:1.65 }}>{a.summary}</p>
          </div>

          {a.takeaways.length > 0 && (
            <>
              <h2 className="mb-3 text-xs uppercase" style={{ fontFamily:MONO, color:c.faint, letterSpacing:"0.08em" }}>Key takeaways</h2>
              <ul className="mb-7 space-y-2.5">
                {a.takeaways.map((t, i) => (
                  <li key={i} className="flex gap-2.5 text-sm">
                    <Check size={16} style={{ color:c.accent, flexShrink:0, marginTop:2 }} />
                    <span style={{ lineHeight:1.55 }}>{t}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {a.url && (
            <a href={a.url} target="_blank" rel="noopener noreferrer"
              className="mb-8 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm"
              style={{ background:c.accent, color:"#fff", fontFamily:MONO, fontWeight:500 }}>
              Read original ({a.src}) <ArrowUpRight size={16} />
            </a>
          )}

          {related.length > 0 && (
            <>
              <h2 className="mb-3 text-xs uppercase" style={{ fontFamily:MONO, color:c.faint, letterSpacing:"0.08em" }}>Related</h2>
              <div className="flex flex-col gap-2">
                {related.map((r) => (
                  <button key={r.id} onClick={() => onOpen(r)}
                    className="flex items-center gap-3 rounded-lg p-3 text-left"
                    style={{ border:`1px solid ${c.border}`, background:c.surface }}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm" style={{ fontFamily:DISPLAY, fontWeight:500 }}>{r.title}</div>
                      <div className="text-xs" style={{ fontFamily:MONO, color:c.faint }}>{nsOf(r.src)} · {r.read} min</div>
                    </div>
                    <ChevronRight size={16} style={{ color:c.faint, flexShrink:0 }} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------- composer ---------------------------- */
const PLACEHOLDER = `Paste anything. A few examples that all work:

  https://arxiv.org/abs/2506.01844

  SmolVLA: a vision-language-action model for affordable robotics
  Compact VLA trained on community data, runs on consumer hardware.
  https://arxiv.org/abs/2506.01844

  Title: Genie 3
  Source: DeepMind
  Domain: Embodied AI / Sim
  Tags: World Models, Transformers
  Summary: An interactive world model...
  Takeaways:
  - Real-time generation at 720p`;

function Composer({ c, mode, entry, onClose, onSave, flash }) {
  const [text, setText] = useState(() => (mode === "edit" && entry ? toText(entry) : ""));
  const [draft, setDraft] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [busy, setBusy] = useState(false);
  const [fetchErr, setFetchErr] = useState(null);

  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  // Live parse as you type.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!text.trim()) { setDraft(null); setWarnings([]); return; }
      const r = parseText(text);
      if (r) { setDraft(r.entry); setWarnings(r.warnings); }
    }, 180);
    return () => clearTimeout(t);
  }, [text]);

  const arxivId = extractArxivId(text);

  const fetchArxiv = async () => {
    if (!arxivId) return;
    setBusy(true); setFetchErr(null);
    try {
      const res = await fetch(`/api/arxiv?id_list=${encodeURIComponent(arxivId)}`);
      if (!res.ok) throw new Error(`status ${res.status}`);
      const xml = await res.text();
      const parsed = parseArxivAtom(xml);
      if (!parsed) throw new Error("no entry in response");
      setText(toText(parsed.entry));
      setWarnings(parsed.warnings);
      flash("Pulled metadata from arXiv");
    } catch (e) {
      setFetchErr("Could not reach the arXiv proxy. It runs on the deployed site and under `vercel dev`. Paste the details as text instead.");
    } finally { setBusy(false); }
  };

  const patch = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const field = { background:c.surface2, border:`1px solid ${c.border}`, color:c.ink, fontFamily:MONO, fontSize:12 };

  return (
    <div className="fixed inset-0 z-[55] flex items-start justify-center overflow-y-auto p-4 sm:p-8" style={{ background:c.overlay }} onClick={onClose}>
      <div className="w-full max-w-3xl rounded-2xl" style={{ background:c.bg, border:`1px solid ${c.border}` }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom:`1px solid ${c.border}` }}>
          <div>
            <div style={{ fontFamily:DISPLAY, fontWeight:600, fontSize:15 }}>{mode === "edit" ? "Edit entry" : "Add entry"}</div>
            <div style={{ fontFamily:MONO, fontSize:11, color:c.faint }}>Write plain text, it structures itself</div>
          </div>
          <button onClick={onClose} style={{ color:c.muted }}><X size={18} /></button>
        </div>

        <div className="grid gap-5 p-5 md:grid-cols-2">
          <div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={PLACEHOLDER} rows={16}
              className="w-full resize-y rounded-lg p-3 text-sm outline-none"
              style={{ background:c.surface2, border:`1px solid ${c.border}`, color:c.ink, fontFamily:MONO, fontSize:12, lineHeight:1.6 }} />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {arxivId && (
                <Btn c={c} onClick={fetchArxiv} disabled={busy}>
                  <Link2 size={13} /> {busy ? "Fetching…" : `Fetch arXiv ${arxivId}`}
                </Btn>
              )}
              <span className="text-xs" style={{ fontFamily:MONO, color:c.faint }}>
                {text.trim() ? "parsed live" : "waiting for input"}
              </span>
            </div>
            {fetchErr && (
              <p className="mt-2 text-xs" style={{ color:c.amber, lineHeight:1.5 }}>{fetchErr}</p>
            )}
          </div>

          <div>
            <div className="mb-2 text-xs uppercase" style={{ fontFamily:MONO, color:c.faint, letterSpacing:"0.08em" }}>Preview</div>
            {!draft ? (
              <div className="rounded-xl p-6 text-center text-sm" style={{ border:`1px dashed ${c.border}`, color:c.faint }}>
                Nothing parsed yet
              </div>
            ) : (
              <>
                <div className="rounded-xl p-4" style={{ background:c.surface, border:`1px solid ${c.border}` }}>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span style={{ fontFamily:MONO, fontSize:11, color:c.accent }}>{nsOf(draft.src)}</span>
                    <span style={{ fontFamily:MONO, fontSize:11, color:c.faint }}>{fmtDate(draft.date)}</span>
                  </div>
                  <div className="mb-1.5" style={{ fontFamily:DISPLAY, fontWeight:600, fontSize:15, lineHeight:1.3 }}>{draft.title}</div>
                  <p className="mb-2 text-xs" style={{ color:c.muted, display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{draft.summary}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded px-1.5 py-0.5" style={{ fontFamily:MONO, fontSize:10, background:c.surface2, color:c.muted }}>{draft.domain}</span>
                    {draft.tags.map((t) => <span key={t} style={{ fontFamily:MONO, fontSize:10, color:c.faint }}>#{t}</span>)}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <input value={draft.src} onChange={(e) => patch("src", e.target.value)} placeholder="Source" className="rounded-lg px-2 py-1.5 outline-none" style={field} />
                  <input value={draft.author} onChange={(e) => patch("author", e.target.value)} placeholder="Author" className="rounded-lg px-2 py-1.5 outline-none" style={field} />
                  <select value={draft.domain} onChange={(e) => patch("domain", e.target.value)} className="rounded-lg px-2 py-1.5 outline-none" style={field}>
                    {[...new Set([draft.domain, ...DOMAIN_LIST])].map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input type="date" value={draft.date} onChange={(e) => patch("date", e.target.value)} className="rounded-lg px-2 py-1.5 outline-none" style={field} />
                  <select value={draft.level} onChange={(e) => patch("level", e.target.value)} className="rounded-lg px-2 py-1.5 outline-none" style={field}>
                    {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <select value={draft.focus} onChange={(e) => patch("focus", e.target.value)} className="rounded-lg px-2 py-1.5 outline-none" style={field}>
                    {FOCUS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <input value={draft.tags.join(", ")} onChange={(e) => patch("tags", e.target.value.split(/[,;]+/).map((s) => s.trim()).filter(Boolean))}
                    placeholder="Tags" className="col-span-2 rounded-lg px-2 py-1.5 outline-none" style={field} />
                  <input value={draft.url} onChange={(e) => patch("url", e.target.value)} placeholder="URL" className="col-span-2 rounded-lg px-2 py-1.5 outline-none" style={field} />
                </div>

                {warnings.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {warnings.map((w, i) => (
                      <li key={i} className="flex gap-1.5 text-xs" style={{ color:c.amber, fontFamily:MONO, fontSize:11 }}>
                        <AlertTriangle size={12} style={{ flexShrink:0, marginTop:2 }} /> {w}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5" style={{ borderTop:`1px solid ${c.border}` }}>
          <Btn c={c} onClick={onClose}>Cancel</Btn>
          <Btn c={c} tone="solid" disabled={!draft} onClick={() => draft && onSave(draft, mode, entry?.id)}>
            <Check size={14} /> {mode === "edit" ? "Save changes" : "Add to library"}
          </Btn>
        </div>
      </div>
    </div>
  );
}
