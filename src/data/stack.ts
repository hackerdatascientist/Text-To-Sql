import type { LucideIcon } from 'lucide-react';
import {
  Atom,
  Binary,
  Boxes,
  Braces,
  Container,
  Cpu,
  Database,
  FileCode2,
  Layers,
  Leaf,
  Server,
  Sparkles,
} from 'lucide-react';

export type Tech = {
  name: string;
  category: string;
  glyph: string;
  icon: LucideIcon;
  accent: string;
};

export const techStack: Tech[] = [
  { name: 'Python', category: 'Backend language', glyph: 'Py', icon: Binary, accent: '#5c93ff' },
  { name: 'FastAPI', category: 'API layer', glyph: 'FA', icon: Server, accent: '#22d3ee' },
  { name: 'React', category: 'Interface', glyph: 'Re', icon: Atom, accent: '#67e8f9' },
  { name: 'TypeScript', category: 'Type safety', glyph: 'TS', icon: FileCode2, accent: '#8ab8ff' },
  { name: 'PostgreSQL', category: 'Relational store', glyph: 'PG', icon: Database, accent: '#5c93ff' },
  { name: 'MongoDB', category: 'Document store', glyph: 'Mo', icon: Leaf, accent: '#7ee7c7' },
  {
    name: 'Hugging Face Transformers',
    category: 'Model runtime',
    glyph: 'HF',
    icon: Sparkles,
    accent: '#f9c97c',
  },
  { name: 'PEFT', category: 'Adapter training', glyph: 'PE', icon: Layers, accent: '#a78bfa' },
  { name: 'LoRA / QLoRA', category: 'Fine-tuning', glyph: 'Lo', icon: Boxes, accent: '#a78bfa' },
  { name: 'DeBERTa-v3', category: 'Candidate ranking', glyph: 'Dv3', icon: Braces, accent: '#8ab8ff' },
  { name: 'PyTorch', category: 'Deep learning', glyph: 'Pt', icon: Cpu, accent: '#f9c97c' },
  { name: 'Three.js', category: '3D interface', glyph: '3js', icon: Container, accent: '#67e8f9' },
];

export type Principle = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export const securityPrinciples: Principle[] = [
  {
    title: 'Read-Only Query Execution',
    description:
      'Generated statements run against a read-only role. Write, DDL and administrative statements are rejected before execution.',
    icon: Database,
  },
  {
    title: 'SQL Validation',
    description:
      'Every candidate is parsed and checked for statement type, dangerous clauses and malformed structure before it reaches the engine.',
    icon: FileCode2,
  },
  {
    title: 'Permission-Based Database Access',
    description:
      'Connections use scoped credentials. Whatever the SQL role cannot read, the generator cannot reveal.',
    icon: Server,
  },
  {
    title: 'Query Timeout & Resource Limits',
    description:
      'Statement timeouts, row caps and cancelled plans keep a single question from monopolising the database.',
    icon: Cpu,
  },
];

export const capabilities = [
  {
    title: 'Automatic Schema Discovery',
    description: 'Reads tables, columns, types and relations from an authorised connection.',
    icon: Database,
  },
  {
    title: 'Intelligent Schema Linking',
    description: 'Narrows a large schema down to the tables and columns this question needs.',
    icon: Boxes,
  },
  {
    title: 'Ambiguity Detection',
    description: 'Recognises when one question carries several defensible meanings.',
    icon: Sparkles,
  },
  {
    title: 'Interactive Clarification',
    description: 'Asks one precise question with options that map to real columns.',
    icon: FileCode2,
  },
  {
    title: 'Multi-Database Generation',
    description: 'Emits PostgreSQL, MySQL or MongoDB syntax from one resolved intent.',
    icon: Layers,
  },
];
