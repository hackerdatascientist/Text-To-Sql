import type { LucideIcon } from 'lucide-react';
import {
  Braces,
  BrainCircuit,
  ScanSearch,
  Split,
  Trophy,
} from 'lucide-react';

export type AlgorithmVisual =
  | 'schema-link'
  | 'ambiguity'
  | 'decoder'
  | 'ranker'
  | 'execution';

export type Algorithm = {
  id: string;
  index: string;
  title: string;
  short: string;
  description: string;
  bullets: string[];
  tags: string[];
  icon: LucideIcon;
  visual: AlgorithmVisual;
};

export const algorithms: Algorithm[] = [
  {
    id: 'schema-linking',
    index: '01',
    title: 'Schema Linking Model',
    short: 'Question → tables & columns',
    description:
      'Identifies the relevant tables and columns from the user’s question before a single token of query syntax is produced.',
    bullets: [
      'Ranks tables, columns and foreign-key paths against the question',
      'Prunes wide schemas down to the relevant slice',
      'Produces the grounding context passed to the generator',
    ],
    tags: ['Retrieval', 'Ranking', 'Schema-aware'],
    icon: ScanSearch,
    visual: 'schema-link',
  },
  {
    id: 'ambiguity-detection',
    index: '02',
    title: 'Ambiguity Detection Classifier',
    short: 'One question → many meanings',
    description:
      'Detects whether a question has multiple plausible interpretations given the linked schema, instead of committing to a silent guess.',
    bullets: [
      'Scores the question against candidate interpretation sets',
      'Flags under-specified columns, aggregates and filters',
      'Emits the clarification options shown to the user',
    ],
    tags: ['Classification', 'Intent', 'Calibration'],
    icon: Split,
    visual: 'ambiguity',
  },
  {
    id: 'lora-generator',
    index: '03',
    title: 'LoRA / QLoRA Fine-Tuned Decoder',
    short: 'Question + schema + intent → query',
    description:
      'A parameter-efficient fine-tuned decoder-only transformer that generates database queries from the question, linked schema and the clarification response.',
    bullets: [
      'Low-rank adapters keep training affordable on modest hardware',
      'Conditioned on resolved intent, not raw ambiguity',
      'Samples several candidates instead of returning one guess',
    ],
    tags: ['PEFT', 'LoRA / QLoRA', 'Generation'],
    icon: BrainCircuit,
    visual: 'decoder',
  },
  {
    id: 'cross-encoder',
    index: '04',
    title: 'DeBERTa-v3 Cross-Encoder',
    short: 'Candidates → relevance scores',
    description:
      'Evaluates and ranks generated query candidates by reading the question and each candidate jointly, scoring semantic relevance rather than surface form.',
    bullets: [
      'Joint question–candidate encoding for fine-grained relevance',
      'Re-ranks beam candidates before any execution happens',
      'Supplies one half of the final selection evidence',
    ],
    tags: ['Re-ranking', 'DeBERTa-v3', 'Verification'],
    icon: Braces,
    visual: 'ranker',
  },
  {
    id: 'execution-ranking',
    index: '05',
    title: 'Execution-Based Ranking',
    short: 'Model score + execution evidence',
    description:
      'An execution-informed ranking component — not a separately trained model. It combines cross-encoder scores with read-only execution evidence to pick the best candidate.',
    bullets: [
      'Runs candidates in a read-only, timeout-bounded sandbox',
      'Checks validity, empty-result risk and row shape',
      'Fuses evidence with model scores into a final ranking',
    ],
    tags: ['Ranking', 'Validation', 'Not a trained model'],
    icon: Trophy,
    visual: 'execution',
  },
];
