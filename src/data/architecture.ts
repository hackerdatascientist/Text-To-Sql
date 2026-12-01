export type ArchNode = {
  id: string;
  label: string;
  kicker: string;
  summary: string;
  detail: string;
  tags: string[];
};

export const archNodes: Record<string, ArchNode> = {
  question: {
    id: 'question',
    label: 'User Question',
    kicker: 'Input',
    summary: 'Natural language in. No SQL knowledge, no column names required.',
    detail:
      'The request enters as plain language. Text2Query keeps the raw question as the ground truth for every later stage, so rankings are always judged against what the user actually asked.',
    tags: ['Natural language', 'No schema knowledge'],
  },
  schema: {
    id: 'schema',
    label: 'Schema Linking & Retrieval',
    kicker: 'Grounding',
    summary: 'Relevant tables, columns and relations are retrieved for this question.',
    detail:
      'A schema linker scores every table and column against the question, follows foreign-key paths and returns a compact schema slice. Only this slice is handed to the models, which keeps prompts small and grounded.',
    tags: ['Table ranking', 'Column linking', 'FK paths'],
  },
  ambiguity: {
    id: 'ambiguity',
    label: 'Ambiguity Detection',
    kicker: 'Classifier',
    summary: 'Checks whether the question supports more than one valid interpretation.',
    detail:
      'The classifier compares the question against the linked schema and proposes competing interpretations with confidence scores. Under-specified aggregates, columns and filters are the usual source of ambiguity.',
    tags: ['Interpretation set', 'Confidence', 'Threshold'],
  },
  decision: {
    id: 'decision',
    label: 'Is the question ambiguous?',
    kicker: 'Decision',
    summary: 'A calibrated threshold decides between clarifying and generating.',
    detail:
      'If two or more interpretations pass the confidence threshold, the engine asks the user. If exactly one interpretation dominates, it proceeds immediately — clarification is never asked for its own sake.',
    tags: ['Routing', 'Threshold', 'No guesswork'],
  },
  clarify: {
    id: 'clarify',
    label: 'Generate Clarification Question',
    kicker: 'Yes branch',
    summary: 'A short question with concrete, schema-grounded options.',
    detail:
      'Options are generated from real columns and aggregates, not invented phrases, so every choice maps to something the database can answer. Each option is stored as a canonical intent.',
    tags: ['Options', 'Schema-grounded'],
  },
  response: {
    id: 'response',
    label: 'Receive User Response',
    kicker: 'Yes branch',
    summary: 'The user selects the meaning they intended.',
    detail:
      'A single click resolves the ambiguity. Free-text answers are accepted too and mapped back onto the interpretation set, with unrecognised answers routed to a re-ask instead of a guess.',
    tags: ['Selection', 'Free text', 'Re-ask'],
  },
  resolve: {
    id: 'resolve',
    label: 'Resolve User Intent',
    kicker: 'Yes branch',
    summary: 'The chosen option becomes a structured intent object.',
    detail:
      'The intent object records the metric, filters, ordering, limit and the database target. It travels with the question into generation, so every downstream stage works from the same resolved meaning.',
    tags: ['Intent object', 'Traceable'],
  },
  direct: {
    id: 'direct',
    label: 'Proceed With Direct Intent',
    kicker: 'No branch',
    summary: 'One interpretation dominates — generation starts without interrupting.',
    detail:
      'An unambiguous question takes the fast path. The single interpretation is promoted to an intent object and the pipeline continues, so clarification adds latency only where it adds value.',
    tags: ['Fast path', 'Single interpretation'],
  },
  generator: {
    id: 'generator',
    label: 'LoRA / QLoRA Query Generator',
    kicker: 'Generation',
    summary: 'A fine-tuned decoder generates candidates from the resolved intent.',
    detail:
      'The generator receives the question, the linked schema and the resolved intent. Parameter-efficient adapters make the model cheap to fine-tune and cheap to serve, and sampling produces several candidates rather than one irreversible guess.',
    tags: ['Decoder-only', 'PEFT', 'Beam sampling'],
  },
  candidates: {
    id: 'candidates',
    label: 'Multiple Query Candidates',
    kicker: 'Candidates',
    summary: 'Several syntactically valid drafts of the same intent.',
    detail:
      'Candidates differ in joins, aggregation style and filters. Keeping a set instead of one answer is what makes verification possible downstream.',
    tags: ['n-best', 'Diversity'],
  },
  verifier: {
    id: 'verifier',
    label: 'DeBERTa-v3 Cross-Encoder Verifier',
    kicker: 'Verification',
    summary: 'Scores each candidate against the question and resolved intent.',
    detail:
      'The cross-encoder reads the intent and each candidate together and produces a relevance score. Candidates that look syntactically plausible but answer a different question are pushed down before execution.',
    tags: ['Cross-encoder', 'Re-ranking'],
  },
  validation: {
    id: 'validation',
    label: 'Execution Validation',
    kicker: 'Validation',
    summary: 'Candidates are parsed, planned and executed read-only under limits.',
    detail:
      'Queries are treated as untrusted. They are validated for statement type, planned by the engine, executed with a timeout and a row cap, and checked for empty or degenerate results.',
    tags: ['Read-only', 'EXPLAIN', 'Timeouts'],
  },
  emit: {
    id: 'emit',
    label: 'Database-Specific Query',
    kicker: 'Emission',
    summary: 'The resolved intent is emitted in the target dialect.',
    detail:
      'The same intent becomes PostgreSQL or MySQL SQL, or a MongoDB find / aggregation pipeline. Dialect emitters keep identifier quoting, limits and aggregation semantics correct for each engine.',
    tags: ['Dialects', 'Quoting', 'Aggregations'],
  },
  result: {
    id: 'result',
    label: 'Final Result',
    kicker: 'Output',
    summary: 'Rows, the query that produced them, and a confidence trail.',
    detail:
      'The interface returns the result set together with the executed query and the interpretation it represents, so a user can audit why this answer — and not another — was produced.',
    tags: ['Rows', 'Provenance', 'Auditable'],
  },
};

export const outputs = [
  {
    id: 'postgresql',
    label: 'PostgreSQL',
    snippet: 'SELECT name, total_marks\nFROM students\nORDER BY total_marks DESC\nLIMIT 3;',
  },
  {
    id: 'mysql',
    label: 'MySQL',
    snippet: 'SELECT `name`, `total_marks`\nFROM `students`\nORDER BY `total_marks` DESC\nLIMIT 3;',
  },
  {
    id: 'mongodb',
    label: 'MongoDB',
    snippet:
      'db.students.find(\n  {},\n  { name: 1, total_marks: 1, _id: 0 }\n).sort({ total_marks: -1 }).limit(3)',
  },
] as const;
