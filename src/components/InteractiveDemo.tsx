import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircleHelp,
  Database,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Table2,
  Terminal,
  Wand2,
} from 'lucide-react';
import { SectionHeading } from './ui/SectionHeading';
import { Reveal } from './ui/Reveal';
import { CodeBlock } from './ui/CodeBlock';
import { AuditTrail } from './AuditTrail';
import { AdminDatabase } from './AdminDatabase';
import {
  buildQuery,
  databaseOptions,
  demoQuestions,
  exampleQuestion,
  interpretations,
  matchScenario,
  noteFor,
  resultFor,
  studentsSchema,
  type DbId,
  type DemoQuestion,
  type MetricId,
} from '../data/demo';
import { askQuery, type ApiQuery } from '../lib/api';

const steps = [
  { key: 'analyze', label: 'Analyzing user question', icon: Search },
  { key: 'schema', label: 'Retrieving database schema', icon: Database },
  { key: 'ambiguity', label: 'Running ambiguity detection', icon: AlertTriangle },
  { key: 'clarify', label: 'Clarifying intent', icon: CircleHelp },
  { key: 'generate', label: 'Generating query candidates', icon: Wand2 },
  { key: 'validate', label: 'Validating query', icon: ShieldCheck },
  { key: 'result', label: 'Preparing result', icon: CheckCircle2 },
];

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

type Option = { id: string; label: string; hint: string; field: string };

type View = {
  source: 'live' | 'simulated';
  dialect: DbId;
  engineNote: string;
  table: string;
  schemaColumns: { name: string; type: string }[];
  ambiguous: boolean;
  ambiguity: { prompt: string; reason: string; options: Option[] } | null;
  rewrite: string;
  sql: string;
  sqlFilename: string;
  language: 'sql' | 'mongodb';
  explanation: string;
  candidateCount: number;
  origin: string;
  checks: { label: string; ok: boolean }[];
  execution: { columns: string[]; rows: (string | number | null)[][] } | null;
  summary: string;
  confidence: { score: number; threshold: number; confident: boolean } | null;
  notice: string;
};

type ConsoleBlockProps = {
  icon: typeof Terminal;
  label: string;
  children: ReactNode;
  tone?: 'neutral' | 'amber' | 'emerald' | 'electric';
};

function ConsoleBlock({ icon: Icon, label, children, tone = 'neutral' }: ConsoleBlockProps) {
  const toneClasses =
    tone === 'amber'
      ? 'border-amber-400/25 bg-amber-400/[0.05]'
      : tone === 'emerald'
        ? 'border-emerald-400/25 bg-emerald-400/[0.05]'
        : tone === 'electric'
          ? 'border-electric-400/25 bg-electric-500/[0.055]'
          : 'border-white/[0.08] bg-white/[0.02]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-xl border p-4 ${toneClasses}`}
    >
      <div className="mb-2 flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-500">{label}</span>
      </div>
      {children}
    </motion.div>
  );
}

function liveView(res: ApiQuery): View {
  const dialect: DbId = res.database === 'mysql' || res.database === 'mongodb' ? res.database : 'postgresql';
  return {
    source: 'live',
    dialect,
    engineNote: res.model ? `model ${res.model}` : 'rule engine',
    table: res.schema?.table ?? 'students',
    schemaColumns: res.schema?.columns ?? [],
    ambiguous: Boolean(res.ambiguity?.ambiguous),
    ambiguity: res.ambiguity
      ? { prompt: res.ambiguity.prompt, reason: res.ambiguity.reason, options: res.ambiguity.options }
      : null,
    rewrite: res.link?.rewrite ?? '',
    sql: res.chosen?.sql ?? '',
    sqlFilename:
      dialect === 'mongodb' ? 'mongo_query.js' : dialect === 'mysql' ? 'query.mysql.sql' : 'query.postgres.sql',
    language: dialect === 'mongodb' ? 'mongodb' : 'sql',
    explanation: res.chosen?.explanation ?? '',
    candidateCount: res.candidates?.length ?? 0,
    origin: res.chosen?.origin ?? 'rules',
    checks: (res.checks ?? []).map((check) => ({ label: check.label, ok: check.ok })),
    execution: res.execution?.ok
      ? { columns: res.execution.columns, rows: res.execution.rows }
      : null,
    summary: res.answer?.summary ?? '',
    confidence: res.confidence
      ? {
          score: res.confidence.score,
          threshold: res.confidence.threshold,
          confident: res.confidence.confident,
        }
      : null,
    notice: res.notice ?? '',
  };
}

function simulatedClarify(scenario: DemoQuestion, dialect: DbId): View {
  return {
    source: 'simulated',
    dialect,
    engineNote: 'sample scenario',
    table: 'students',
    schemaColumns: studentsSchema.map((column) => ({ name: column.name, type: column.type })),
    ambiguous: true,
    ambiguity: {
      prompt: scenario.clarifyPrompt,
      reason: scenario.detector,
      options: scenario.interpretationIds.map((id) => ({
        id,
        label: interpretations[id].label,
        hint: interpretations[id].hint,
        field: interpretations[id].field,
      })),
    },
    rewrite: '',
    sql: '',
    sqlFilename: '',
    language: 'sql',
    explanation: '',
    candidateCount: 0,
    origin: 'rules',
    checks: [],
    execution: null,
    summary: '',
    confidence: null,
    notice: 'Simulated: this dialect is a preview and no database is contacted.',
  };
}

function simulatedResult(db: DbId, metric: MetricId): View {
  const query = buildQuery(db, metric);
  const result = resultFor(metric);
  const validation =
    db === 'mongodb'
      ? ['Operation type: find (read-only)', 'Collection access verified', 'Document cap applied', 'Executed in sandbox']
      : ['Statement type: SELECT (read-only)', 'Parsed and schema-checked', 'Row limit applied', 'Executed with timeout'];

  return {
    source: 'simulated',
    dialect: db,
    engineNote: 'sample scenario',
    table: 'students',
    schemaColumns: studentsSchema.map((column) => ({ name: column.name, type: column.type })),
    ambiguous: false,
    ambiguity: null,
    rewrite: '',
    sql: query.code,
    sqlFilename:
      db === 'mongodb' ? 'mongo_query.js' : db === 'mysql' ? 'query.mysql.sql' : 'query.postgres.sql',
    language: query.language,
    explanation: `${noteFor(metric)} ${query.explanation}`,
    candidateCount: 3,
    origin: 'template',
    checks: validation.map((label) => ({ label, ok: true })),
    execution: { columns: result.columns, rows: result.rows },
    summary: 'Illustrative sample data — nothing was executed.',
    confidence: null,
    notice: 'Simulated preview — the middleware did not answer, so no query was executed.',
  };
}

export function InteractiveDemo() {
  const [question, setQuestion] = useState(exampleQuestion);
  const [db, setDb] = useState<DbId>('postgresql');
  const [stage, setStage] = useState(-1);
  const [view, setView] = useState<View | null>(null);
  const [options, setOptions] = useState<Option[] | null>(null);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [auditToken, setAuditToken] = useState(0);

  const tokenRef = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      tokenRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (panel) panel.scrollTo({ top: panel.scrollHeight, behavior: 'smooth' });
  }, [stage, options, view]);

  const waiting = options !== null;
  const complete = stage >= 7;
  const busy = stage >= 0 && !complete && !waiting;
  const activeDb = databaseOptions.find((option) => option.id === db);

  function reset() {
    tokenRef.current += 1;
    setStage(-1);
    setView(null);
    setOptions(null);
    setPendingQuestion('');
  }

  async function animateResult() {
    setStage(4);
    await sleep(520);
    setStage(5);
    await sleep(360);
    setStage(6);
    await sleep(260);
    setStage(7);
    setAuditToken((value) => value + 1);
  }

  async function finishSimulation(metric: MetricId) {
    setView(simulatedResult(db, metric));
    await animateResult();
  }

  async function generate() {
    if (busy) return;
    const token = ++tokenRef.current;
    const text = question.trim();
    setView(null);
    setOptions(null);
    setPendingQuestion(text);
    setStage(0);

    await sleep(280);
    if (token !== tokenRef.current) return;
    setStage(1);

    const response = await askQuery({ question: text, database: db });
    if (token !== tokenRef.current) return;

    if (!response) {
      const next = matchScenario(text);
      setStage(2);
      await sleep(300);
      if (token !== tokenRef.current) return;
      setStage(3);
      if (next.interpretationIds.length > 1) {
        const fallback = simulatedClarify(next, db);
        setView(fallback);
        setOptions(fallback.ambiguity?.options ?? []);
        return;
      }
      await finishSimulation(next.interpretationIds[0]);
      return;
    }

    const next = liveView(response);
    setStage(2);
    await sleep(220);
    if (token !== tokenRef.current) return;
    setStage(3);
    setView(next);

    if (response.status === 'clarify' && response.ambiguity) {
      setOptions(response.ambiguity.options);
      setAuditToken((value) => value + 1);
      return;
    }

    await animateResult();
  }

  async function choose(id: string) {
    const token = ++tokenRef.current;
    setOptions(null);
    const isLive = view?.source === 'live';
    setStage(4);

    if (!isLive) {
      setView(simulatedResult(db, id as MetricId));
      await animateResult();
      return;
    }

    const response = await askQuery({ question: pendingQuestion, database: db, interpretation: id });
    if (token !== tokenRef.current) return;
    setView(response ? liveView(response) : null);
    await animateResult();
  }

  function loadSample(sample: DemoQuestion) {
    tokenRef.current += 1;
    setQuestion(sample.text);
    reset();
  }

  const stepStatus = (index: number): 'pending' | 'active' | 'done' | 'skipped' => {
    if (stage === -1) return 'pending';
    if (index === 3 && view && !view.ambiguous && stage > 3) return 'skipped';
    if (stage >= 7 || index < stage) return 'done';
    if (index === stage) return waiting ? 'pending' : 'active';
    return 'pending';
  };

  const progress = stage < 0 ? 0 : Math.min(stage + 1, 7) / 7;
  const schemaColumns = view?.schemaColumns.length ? view.schemaColumns : studentsSchema;
  const schemaTable = view?.table ?? 'students';
  const isLive = view?.source === 'live';

  return (
    <section id="demo" aria-labelledby="demo-title" className="section scroll-mt-24">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="Interactive demo"
            title={<span id="demo-title">Experience intelligent query generation</span>}
            description="Type a question, watch the pipeline think, answer one clarification, and see the query the engine emits. All three databases run through the live middleware, each in its own dialect."
          />
        </Reveal>

        <Reveal delay={0.08}>
          <div className="glass mt-12 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg border border-electric-400/25 bg-electric-500/10 text-electric-300">
                  <Terminal className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-[13.5px] font-medium text-white">Text2Query console</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
                    {schemaTable} · {isLive ? 'live schema' : 'sample schema'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] ${
                    isLive
                      ? 'border-emerald-400/30 bg-emerald-400/[0.08] text-emerald-200'
                      : 'border-amber-400/25 bg-amber-400/[0.07] text-amber-200'
                  }`}
                >
                  {isLive ? `live · ${view?.engineNote}` : 'simulated'}
                </span>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-400 transition hover:border-white/25 hover:text-white"
                >
                  <RefreshCw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>

            <p
              className={`border-b px-4 py-2 text-[11px] leading-relaxed sm:px-5 ${
                isLive
                  ? 'border-emerald-400/10 bg-emerald-400/[0.025] text-emerald-200/70'
                  : 'border-white/[0.06] bg-amber-400/[0.025] text-amber-200/70'
              }`}
            >
              {isLive
                ? view?.notice ||
                  'Live middleware: the question is linked against the profiled schema, the SQL is parsed, allow-checked and executed read-only on PostgreSQL.'
                : 'Simulated demonstration — your question is matched to a prepared sample scenario. No database connection is used and no live query is executed.'}
            </p>

            <div className="space-y-4 p-4 sm:p-5">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void generate();
                }}
              >
                <label htmlFor="demo-question" className="mono-label">
                  Natural language question
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      id="demo-question"
                      type="text"
                      value={question}
                      onChange={(event) => setQuestion(event.target.value)}
                      placeholder="Ask something about your data…"
                      autoComplete="off"
                      className="w-full rounded-xl border border-white/10 bg-ink-950/80 py-3 pl-10 pr-3 text-[13.5px] text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-electric-400/50"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !question.trim()}
                    className="btn-primary shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    )}
                    {busy ? 'Working…' : 'Generate Query'}
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <span className="mono-label">Try</span>
                {demoQuestions.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => loadSample(sample)}
                    disabled={busy}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition disabled:opacity-50 ${
                      question === sample.text
                        ? 'border-electric-400/40 bg-electric-500/10 text-electric-200'
                        : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/25 hover:text-slate-200'
                    }`}
                  >
                    {sample.text}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="mono-label">Target database</span>
                <div
                  role="group"
                  aria-label="Target database"
                  className="inline-flex w-full rounded-xl border border-white/10 bg-ink-950/60 p-1 sm:w-auto"
                >
                  {databaseOptions.map((option) => {
                    const selected = db === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setDb(option.id)}
                        aria-pressed={selected}
                        className={`relative flex-1 rounded-lg px-3 py-1.5 text-[11.5px] transition sm:flex-none ${
                          selected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {selected ? (
                          <motion.span
                            layoutId="demo-db-pill"
                            className="absolute inset-0 rounded-lg border border-electric-400/35 bg-electric-500/15"
                            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          />
                        ) : null}
                        <span className="relative z-10">{option.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid border-t border-white/[0.07] lg:grid-cols-[272px_1fr]">
              <div className="border-b border-white/[0.07] p-4 sm:p-5 lg:border-b-0 lg:border-r">
                <div className="flex items-center justify-between">
                  <span className="mono-label">Pipeline</span>
                  <span className="font-mono text-[9.5px] text-slate-500">
                    {stage < 0 ? 'idle' : complete ? 'complete' : `step ${Math.min(stage + 1, 7)}/7`}
                  </span>
                </div>

                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-electric-400 to-cyan-300"
                    initial={false}
                    animate={{ width: `${progress * 100}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                </div>

                <ol className="mt-4">
                  {steps.map((step, index) => {
                    const status = stepStatus(index);
                    const Icon = step.icon;
                    return (
                      <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
                        {index < steps.length - 1 ? (
                          <span
                            aria-hidden="true"
                            className={`absolute left-[11px] top-6 h-[calc(100%-1rem)] w-px ${
                              status === 'done' ? 'bg-emerald-400/30' : 'bg-white/10'
                            }`}
                          />
                        ) : null}
                        <span
                          className={`relative z-10 grid h-[23px] w-[23px] shrink-0 place-items-center rounded-full border transition-colors ${
                            status === 'done'
                              ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                              : status === 'active'
                                ? 'border-electric-400/60 bg-electric-500/20 text-electric-200'
                                : 'border-white/10 bg-ink-950 text-slate-600'
                          }`}
                        >
                          {status === 'done' ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : status === 'active' ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <Icon className="h-3 w-3" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-[12px] leading-snug transition-colors ${
                              status === 'active'
                                ? 'text-white'
                                : status === 'done'
                                  ? 'text-slate-300'
                                  : 'text-slate-500'
                            }`}
                          >
                            {step.label}
                          </p>
                          {status === 'skipped' ? (
                            <p className="font-mono text-[9px] uppercase tracking-wider text-slate-600">
                              skipped · no ambiguity
                            </p>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>

                <div className="mt-4 rounded-lg border border-white/[0.06] bg-ink-950/60 p-3">
                  <div className="flex items-center gap-2">
                    <Table2 className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-slate-400">
                      {schemaTable}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {schemaColumns.map((column) => (
                      <li key={column.name} className="flex items-baseline justify-between gap-2 font-mono text-[10px]">
                        <span className="text-slate-400">{column.name}</span>
                        <span className="text-slate-600">{column.type}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div
                  ref={panelRef}
                  className="space-y-3 lg:max-h-[620px] lg:overflow-y-auto lg:pr-1"
                  aria-live="polite"
                  aria-busy={busy}
                >
                  {stage < 0 ? (
                    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 p-6 text-center">
                      <span className="grid h-12 w-12 place-items-center rounded-2xl border border-electric-400/25 bg-electric-500/10 text-electric-300">
                        <MessageSquare className="h-5 w-5" />
                      </span>
                      <p className="mt-4 font-display text-[15px] text-white">
                        Ask a question to watch the engine think
                      </p>
                      <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-slate-400">
                        The pipeline analyses your question, links the schema, checks for ambiguity,
                        asks for clarification if needed, then generates a database-specific query.
                      </p>
                      <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                        {databaseOptions.map((option) => (
                          <span
                            key={option.id}
                            className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9.5px] text-slate-500"
                          >
                            {option.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {stage >= 0 ? (
                    <ConsoleBlock icon={MessageSquare} label="user question">
                      <p className="text-[13.5px] leading-relaxed text-slate-100">“{pendingQuestion || question}”</p>
                      <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-500">
                        target · {activeDb?.name}
                      </p>
                    </ConsoleBlock>
                  ) : null}

                  {stage >= 1 ? (
                    <ConsoleBlock icon={Table2} label="schema retrieved">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-electric-200">public.{schemaTable}</span>
                        <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-500">
                          1 table · {schemaColumns.length} columns linked
                        </span>
                      </div>
                      <ul className="mt-2.5 grid gap-1 sm:grid-cols-2">
                        {schemaColumns.map((column) => (
                          <li
                            key={column.name}
                            className="flex items-baseline justify-between gap-2 rounded border border-white/[0.05] bg-white/[0.02] px-2 py-1 font-mono text-[10px]"
                          >
                            <span className="text-slate-300">{column.name}</span>
                            <span className="text-slate-600">{column.type}</span>
                          </li>
                        ))}
                      </ul>
                    </ConsoleBlock>
                  ) : null}

                  {stage >= 2 && view === null ? (
                    <ConsoleBlock icon={AlertTriangle} label="ambiguity detection">
                      <p className="flex items-center gap-2 text-[12.5px] text-slate-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-electric-300" />
                        Comparing interpretations against the linked schema…
                      </p>
                    </ConsoleBlock>
                  ) : null}

                  {view?.ambiguous && view.ambiguity ? (
                    <ConsoleBlock icon={AlertTriangle} label="ambiguity detected" tone="amber">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-[14px] font-medium text-amber-100">
                          Ambiguity detected
                        </p>
                        <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-amber-200">
                          {view.ambiguity.options.length} interpretations
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12.5px] text-slate-300">
                        Your question has multiple possible interpretations.
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-400">{view.ambiguity.reason}</p>
                      <ul className="mt-2.5 flex flex-wrap gap-1.5">
                        {view.ambiguity.options.map((option) => (
                          <li
                            key={option.id}
                            className="rounded border border-white/10 bg-ink-950/60 px-2 py-0.5 font-mono text-[9.5px] text-slate-400"
                          >
                            {option.field}
                          </li>
                        ))}
                      </ul>
                    </ConsoleBlock>
                  ) : null}

                  {view && !view.ambiguous && stage >= 3 ? (
                    <ConsoleBlock icon={CheckCircle2} label="ambiguity detection" tone="emerald">
                      <p className="font-display text-[13.5px] font-medium text-emerald-100">
                        No ambiguity detected
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-400">
                        {view.rewrite
                          ? `The question resolves to one interpretation: ${view.rewrite}`
                          : 'The question names an explicit column and threshold, so the engine proceeds without interrupting you.'}
                      </p>
                    </ConsoleBlock>
                  ) : null}

                  {waiting && view?.ambiguity ? (
                    <ConsoleBlock icon={CircleHelp} label="clarification required" tone="electric">
                      <p className="font-display text-[14px] font-medium text-white">{view.ambiguity.prompt}</p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        {view.ambiguity.options.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => void choose(option.id)}
                            aria-label={`Clarify: ${option.label}`}
                            className="group rounded-lg border border-white/10 bg-ink-950/50 p-2.5 text-left transition hover:border-electric-400/45 hover:bg-electric-500/[0.08]"
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-[12px] font-medium text-slate-100">{option.label}</span>
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-electric-400 opacity-0 transition group-hover:opacity-100"
                                aria-hidden="true"
                              />
                            </span>
                            <span className="mt-0.5 block text-[10px] text-slate-500">{option.hint}</span>
                            <span className="mt-1.5 block truncate font-mono text-[9px] text-electric-300/70">
                              {option.field}
                            </span>
                          </button>
                        ))}
                      </div>
                      <p className="mt-2.5 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
                        selection becomes the resolved intent
                      </p>
                    </ConsoleBlock>
                  ) : null}

                  {view?.sql && stage >= 4 ? (
                    <ConsoleBlock icon={Wand2} label={stage === 4 ? 'generating query…' : 'query generated'}>
                      <div className="mb-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[9.5px] text-slate-500">
                        <span className="rounded border border-white/10 px-1.5 py-0.5">
                          {view.candidateCount} candidate{view.candidateCount === 1 ? '' : 's'}
                        </span>
                        <span className="rounded border border-white/10 px-1.5 py-0.5">
                          source · {view.origin}
                        </span>
                        <span className="rounded border border-white/10 px-1.5 py-0.5">best ranked selected</span>
                      </div>
                      <CodeBlock
                        code={view.sql}
                        language={view.language}
                        filename={view.sqlFilename}
                        badge={view.dialect}
                        dense
                      />
                      <p className="mt-2 text-[11.5px] leading-relaxed text-slate-400">{view.explanation}</p>
                    </ConsoleBlock>
                  ) : null}

                  {stage >= 5 && view ? (
                    <ConsoleBlock icon={ShieldCheck} label="validation">
                      <ul className="grid gap-1.5 sm:grid-cols-2">
                        {view.checks.map((check) => (
                          <li key={check.label} className="flex items-start gap-1.5 text-[11px] text-slate-400">
                            {check.ok ? (
                              <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" aria-hidden="true" />
                            ) : (
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" aria-hidden="true" />
                            )}
                            {check.label}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                        generated queries are treated as untrusted
                      </p>
                    </ConsoleBlock>
                  ) : null}

                  {complete && view?.execution ? (
                    <ConsoleBlock icon={CheckCircle2} label="result" tone="emerald">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 font-display text-[14px] font-medium text-emerald-100">
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          {view.summary || 'Query executed.'}
                        </p>
                        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-200/60">
                          {view.source === 'live' ? 'live result set' : 'simulated result set'}
                        </span>
                      </div>

                      <div className="mt-3 overflow-x-auto rounded-lg border border-white/10">
                        <table className="w-full min-w-[260px] border-collapse text-left">
                          <thead>
                            <tr className="bg-white/[0.04]">
                              {view.execution.columns.map((column) => (
                                <th
                                  key={column}
                                  scope="col"
                                  className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.1em] text-slate-400"
                                >
                                  {column}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {view.execution.rows.map((row, rowIndex) => (
                              <tr key={rowIndex} className="border-t border-white/[0.06]">
                                {row.map((cell, cellIndex) => (
                                  <td
                                    key={cellIndex}
                                    className={`px-3 py-1.5 text-[11.5px] ${
                                      cellIndex === 0 ? 'text-slate-200' : 'font-mono text-electric-200'
                                    }`}
                                  >
                                    {cell === null ? '—' : String(cell)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {view.notice ? (
                        <p className="mt-2 text-[10.5px] leading-relaxed text-emerald-200/60">{view.notice}</p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[9px] text-slate-500">
                        <span className="rounded border border-white/10 px-1.5 py-0.5">rows · {view.execution.rows.length}</span>
                        <span className="rounded border border-white/10 px-1.5 py-0.5">engine · {db}</span>
                        {view.confidence ? (
                          <span className="rounded border border-white/10 px-1.5 py-0.5">
                            confidence · {view.confidence.score.toFixed(2)} / {view.confidence.threshold}
                          </span>
                        ) : null}
                      </div>
                    </ConsoleBlock>
                  ) : null}

                  <AnimatePresence>
                    {complete ? (
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="pt-1 text-center text-[11px] text-slate-500"
                      >
                        Change the target database to compare emitted dialects from the same validated plan.
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.09}>
          <AuditTrail refreshToken={auditToken} />
        </Reveal>

        <Reveal delay={0.1}>
          <AdminDatabase />
        </Reveal>

        <Reveal delay={0.1}>
          <p className="mx-auto mt-6 max-w-3xl text-center text-[11px] leading-relaxed text-slate-500">
            Questions run through the middleware: schema profiling, deterministic schema/value linking,
            ambiguity detection, candidate generation, parsing and allow-listing, then read-only execution with
            a row cap. MySQL and MongoDB statements are rendered from the same validated plan, so their rows come
            from the embedded dataset rather than an external MySQL or MongoDB server.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
