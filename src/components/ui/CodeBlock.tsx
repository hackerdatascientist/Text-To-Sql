import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export type CodeLanguage = 'sql' | 'mongodb' | 'text';

type Token = { text: string; cls: string };

const SQL_KEYWORDS = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'ORDER',
  'GROUP',
  'BY',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'JOIN',
  'LEFT',
  'RIGHT',
  'INNER',
  'OUTER',
  'ON',
  'AS',
  'AND',
  'OR',
  'NOT',
  'NULL',
  'IS',
  'IN',
  'LIKE',
  'ILIKE',
  'DISTINCT',
  'ASC',
  'DESC',
  'UNION',
  'ALL',
  'WITH',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'OVER',
  'PARTITION',
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'TABLE',
  'VALUES',
  'INTO',
  'BETWEEN',
  'EXISTS',
  'TRUE',
  'FALSE',
]);

const MONGO_KEYWORDS = new Set([
  'db',
  'find',
  'aggregate',
  'sort',
  'limit',
  'skip',
  'project',
  'match',
  'group',
  'addFields',
  'lookup',
  'unwind',
  'count',
  'pretty',
]);

const TOKEN_PATTERN =
  /(\/\/[^\n]*|--[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([$A-Za-z_][A-Za-z0-9_$]*)|([{}[\]().,;:*=<>!+\-/])|(\s+)|([\s\S])/g;

function tokenize(code: string, language: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  TOKEN_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TOKEN_PATTERN.exec(code)) !== null) {
    const [raw, comment, str, num, ident, punct, space, other] = match;

    if (comment !== undefined) tokens.push({ text: raw, cls: 'tok-comment' });
    else if (str !== undefined) tokens.push({ text: raw, cls: 'tok-string' });
    else if (num !== undefined) tokens.push({ text: raw, cls: 'tok-number' });
    else if (ident !== undefined) {
      if (language === 'sql' && SQL_KEYWORDS.has(ident.toUpperCase())) {
        tokens.push({ text: raw, cls: 'tok-keyword' });
      } else if (ident.startsWith('$')) {
        tokens.push({ text: raw, cls: 'tok-op' });
      } else if (language === 'mongodb' && MONGO_KEYWORDS.has(ident)) {
        tokens.push({ text: raw, cls: locFollowsCall(code, match.index, raw) ? 'tok-func' : 'tok-keyword' });
      } else if (locFollowsCall(code, match.index, raw)) {
        tokens.push({ text: raw, cls: 'tok-func' });
      } else if (language === 'sql' && isQuotedContext(code, match.index)) {
        tokens.push({ text: raw, cls: 'tok-field' });
      } else {
        tokens.push({ text: raw, cls: language === 'mongodb' ? 'tok-field' : 'tok-field' });
      }
    } else if (punct !== undefined) tokens.push({ text: raw, cls: 'tok-punct' });
    else if (space !== undefined) tokens.push({ text: raw, cls: '' });
    else if (other !== undefined) tokens.push({ text: raw, cls: '' });
  }

  return tokens;
}

function locFollowsCall(code: string, index: number, raw: string) {
  let i = index + raw.length;
  while (i < code.length && code[i] === ' ') i += 1;
  return code[i] === '(';
}

function isQuotedContext(code: string, index: number) {
  let i = index - 1;
  while (i >= 0 && code[i] === ' ') i -= 1;
  return code[i] === '"' || code[i] === '`';
}

type CodeBlockProps = {
  code: string;
  language?: CodeLanguage;
  filename?: string;
  badge?: string;
  className?: string;
  dense?: boolean;
};

export function CodeBlock({
  code,
  language = 'sql',
  filename = 'generated_query',
  badge,
  className = '',
  dense = false,
}: CodeBlockProps) {
  const tokens = useMemo(() => tokenize(code, language), [code, language]);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border border-white/10 bg-[#050a14]/95 ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.02] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-electric-400/60" />
          </span>
          <span className="truncate font-mono text-[11px] tracking-wide text-slate-400">
            {filename}
          </span>
          {badge ? (
            <span className="hidden rounded border border-electric-400/25 bg-electric-500/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-electric-300 sm:inline">
              {badge}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/10 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 transition hover:border-electric-400/40 hover:text-white"
          aria-label="Copy query to clipboard"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre
        className={`code-scroll overflow-x-auto px-4 ${dense ? 'py-3' : 'py-4'} font-mono text-[12.5px] leading-[1.75] text-slate-200 sm:text-[13px]`}
      >
        <code>
          {tokens.map((token, i) =>
            token.cls ? (
              <span key={i} className={token.cls}>
                {token.text}
              </span>
            ) : (
              <span key={i}>{token.text}</span>
            ),
          )}
        </code>
      </pre>
    </div>
  );
}
