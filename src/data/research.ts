export type EvalMetric = {
  name: string;
  definition: string;
  method: string;
};

export const evaluationMetrics: EvalMetric[] = [
  {
    name: 'Schema Linking Accuracy',
    definition: 'Did the linker retrieve the tables and columns the question actually needs?',
    method: 'Precision / recall against annotated schema references.',
  },
  {
    name: 'Ambiguity Detection F1',
    definition: 'Does the classifier flag genuinely ambiguous questions without over-asking?',
    method: 'F1 over a held-out set with human-verified interpretation labels.',
  },
  {
    name: 'Clarification Resolution Accuracy',
    definition: 'After the user answers, is the resolved intent the one they meant?',
    method: 'Agreement between resolved intent and annotated intent.',
  },
  {
    name: 'SQL Exact Match',
    definition: 'Does the generated query match the reference query structurally?',
    method: 'Normalised string and AST comparison on the evaluation set.',
  },
  {
    name: 'Execution Accuracy',
    definition: 'Does the query return the correct result set on the real database?',
    method: 'Result-set comparison after read-only execution.',
  },
  {
    name: 'Invalid Query Rate',
    definition: 'How often does generation produce a query that fails to parse or run?',
    method: 'Share of candidates rejected by the validator or engine.',
  },
  {
    name: 'Response Time',
    definition: 'End-to-end latency, with and without a clarification round trip.',
    method: 'Median and p95 wall-clock time per request.',
  },
];

export type ComparisonPoint = {
  label: string;
  direct: number;
  clarified: number;
};

/** Illustrative layout values only — not experimental results. */
export const illustrativeComparison: ComparisonPoint[] = [
  { label: 'Interpretation match', direct: 46, clarified: 78 },
  { label: 'Execution accuracy', direct: 52, clarified: 81 },
  { label: 'Invalid query rate', direct: 27, clarified: 9 },
  { label: 'Clarification recall', direct: 0, clarified: 86 },
];

export const evaluationProtocol = [
  'Build a question set where ambiguous items carry human-verified interpretation labels.',
  'Run identical schema context and model weights for the direct and clarification-aware conditions.',
  'Compare exact match, execution accuracy and invalid-query rate on the same held-out split.',
  'Report latency overhead so the accuracy gain can be weighed against the extra interaction.',
  'Publish negative results: cases where clarification adds friction without improving accuracy.',
];

export type PhaseStatus = 'planned' | 'in-progress' | 'complete';

export type Phase = {
  index: string;
  title: string;
  description: string;
  status: PhaseStatus;
  items: string[];
};

export const roadmap: Phase[] = [
  {
    index: '01',
    title: 'Database Connection & Schema Discovery',
    description: 'Authorised connections, schema introspection and a cached schema model.',
    status: 'in-progress',
    items: ['Connection manager', 'Schema introspection', 'Metadata cache'],
  },
  {
    index: '02',
    title: 'Schema Linking & Retrieval',
    description: 'Rank and retrieve the relevant subset of tables, columns and relations.',
    status: 'planned',
    items: ['Table ranking', 'Column linking', 'FK path expansion'],
  },
  {
    index: '03',
    title: 'Ambiguity Detection',
    description: 'Classify questions by interpretation multiplicity with calibrated confidence.',
    status: 'planned',
    items: ['Interpretation sets', 'Threshold calibration'],
  },
  {
    index: '04',
    title: 'Clarification & Intent Resolution',
    description: 'Generate precise clarification options and resolve answers into an intent object.',
    status: 'planned',
    items: ['Option generation', 'Intent object', 'Re-ask handling'],
  },
  {
    index: '05',
    title: 'SQL Query Generation',
    description: 'Fine-tune a decoder with LoRA / QLoRA on grounded question–query pairs.',
    status: 'planned',
    items: ['LoRA adapters', 'n-best sampling', 'Dialect emitters'],
  },
  {
    index: '06',
    title: 'Query Verification & Validation',
    description: 'Cross-encoder re-ranking plus read-only execution evidence.',
    status: 'planned',
    items: ['DeBERTa-v3 reranker', 'Execution validation', 'Safety guards'],
  },
  {
    index: '07',
    title: 'MongoDB Integration',
    description: 'Document-aware intent mapping, find queries and aggregation pipelines.',
    status: 'planned',
    items: ['Collection linking', 'Pipeline builder'],
  },
  {
    index: '08',
    title: 'Evaluation & Optimization',
    description: 'Ablations, latency work and honest reporting of what clarification buys.',
    status: 'planned',
    items: ['Benchmark harness', 'Ablation study', 'Latency tuning'],
  },
];

export const team = [
  {
    initials: 'ML',
    name: 'Team Member Name',
    role: 'Machine Learning Lead',
    focus: 'Schema linking, ambiguity modelling and the LoRA / QLoRA generator.',
    tags: ['Model training', 'Evaluation'],
  },
  {
    initials: 'BE',
    name: 'Team Member Name',
    role: 'Backend & Systems Engineer',
    focus: 'FastAPI services, schema discovery, validation sandbox and query execution.',
    tags: ['FastAPI', 'Databases'],
  },
  {
    initials: 'IR',
    name: 'Team Member Name',
    role: 'Interface & Research Engineer',
    focus: 'Clarification UX, query visualisation and the evaluation dashboard.',
    tags: ['React', 'Research'],
  },
];

export const faqs = [
  {
    question: 'What is Text2Query?',
    answer:
      'Text2Query is a natural-language database query engine. It takes a plain-language question, works out which tables and columns it refers to, detects whether the question can be read in more than one way, asks for clarification when needed, then generates a query for PostgreSQL, MySQL or MongoDB.',
  },
  {
    question: 'How does ambiguity detection work?',
    answer:
      'The question is matched against the linked schema to build a set of plausible interpretations — for example internal marks, external marks or total marks. A classifier scores each interpretation. If more than one remains plausible, the question is treated as ambiguous and the user is asked to choose.',
  },
  {
    question: 'Does the user need to provide the database schema?',
    answer:
      'No. Once an authorised connection is configured, Text2Query introspects the database and builds its own schema model of tables, columns, types and relationships. The user only supplies a question.',
  },
  {
    question: 'Which databases are supported?',
    answer:
      'PostgreSQL and MySQL are the primary relational targets, with MongoDB for document data. Each has its own emitter, so identifier quoting, limits and aggregation semantics follow that database rather than one generic dialect.',
  },
  {
    question: 'How does the system generate clarification questions?',
    answer:
      'Clarification options are derived from the interpretation set and grounded in real schema elements. Instead of asking a vague “can you be more specific?”, it offers concrete choices such as Internal Marks, External Marks or Total Marks.',
  },
  {
    question: 'What is LoRA/QLoRA?',
    answer:
      'They are parameter-efficient fine-tuning methods. Instead of retraining a whole large language model, small low-rank adapter weights are trained while the base model stays frozen. QLoRA adds quantisation, which lowers memory use further. This makes domain fine-tuning feasible on limited hardware.',
  },
  {
    question: 'What is the role of DeBERTa-v3?',
    answer:
      'DeBERTa-v3 is used as a cross-encoder verifier. It reads the user intent and a candidate query together and scores how well that candidate answers the request. Those scores re-rank candidates that a generator produced, catching fluent but semantically wrong queries.',
  },
  {
    question: 'Can the system generate MongoDB queries?',
    answer:
      'Yes. The resolved intent can be emitted as a MongoDB find query for simple projections and sorts, or as an aggregation pipeline when the intent needs computed fields or grouping.',
  },
  {
    question: 'Does the system execute queries directly?',
    answer:
      'Execution is deliberately constrained. Generated queries are treated as untrusted: they are validated, then executed through a read-only role with statement timeouts and row limits. Write and administrative statements are rejected.',
  },
  {
    question: 'How does Text2Query reduce incorrect query generation?',
    answer:
      'By resolving meaning before syntax. Clarification removes the interpretation guess, multiple candidates are generated instead of one, a cross-encoder ranks them against the resolved intent, and execution validation rejects queries that fail or look degenerate. The demo on this site is a simulation of that workflow.',
  },
];
