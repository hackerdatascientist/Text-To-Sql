import { humanize } from './link.js';

const ID_SUFFIX = /(^id$|_id$|uuid$)/;

function isMeasure(column) {
  return column.numeric && !ID_SUFFIX.test(column.name);
}

function option(table, column, hint) {
  return {
    id: `${table.name}.${column.name}`,
    label: humanize(column.name),
    field: column.name,
    hint: hint || `${column.type} · ${table.name}.${column.name}`,
  };
}

/**
 * Ambiguity resolution (diagram block 3). Ambiguity is derived from the linked
 * schema: one token matching several columns, or a ranking with no stated measure.
 */
export function detectAmbiguity({ question, table, link }) {
  const lower = question.toLowerCase();

  const groups = [...link.tokenMatches.entries()]
    .map(([token, columns]) => ({
      token,
      columns: columns.filter((entry) => entry.table === table.name).map((entry) => entry.column),
    }))
    .filter((group) => group.columns.length > 1)
    // A clearer token elsewhere in the question removes the ambiguity.
    .filter((group) => !group.columns.some((column) => link.uniqueColumns.has(`${table.name}.${column.name}`)))
    .sort((a, b) => b.columns.length - a.columns.length);

  if (groups.length) {
    const group = groups[0];
    const columns = dedupe(group.columns);
    return {
      ambiguous: true,
      reason: `“${group.token}” matches ${columns.length} columns`,
      prompt: `Which ${group.token} do you mean?`,
      options: columns.map((column) => option(table, column)),
      token: group.token,
    };
  }

  const measures = table.columns.filter(isMeasure);
  if (link.ranking && measures.length > 1 && !link.measure) {
    const mention = /(perform|rank|better|compare|score)/.test(lower);
    return {
      ambiguous: true,
      reason: 'ranking question without a stated measure',
      prompt: mention ? 'What does “top-performing” mean here?' : 'Which measure should the ranking use?',
      options: measures.map((column) => option(table, column)),
      token: null,
    };
  }

  if (link.comparison && !link.measure && measures.length > 1) {
    return {
      ambiguous: true,
      reason: 'filter without a stated column',
      prompt: 'Which column should the threshold apply to?',
      options: measures.map((column) => option(table, column)),
      token: null,
    };
  }

  return { ambiguous: false, reason: 'single interpretation', prompt: '', options: [], token: null };
}

function dedupe(columns) {
  const seen = new Set();
  return columns.filter((column) => {
    if (seen.has(column.name)) return false;
    seen.add(column.name);
    return true;
  });
}

export function resolveInterpretation(interpretation, table) {
  if (!interpretation) return null;
  const field = String(interpretation).includes('.')
    ? String(interpretation).split('.').pop()
    : String(interpretation);
  return table.columns.find((column) => column.name === field) || null;
}
