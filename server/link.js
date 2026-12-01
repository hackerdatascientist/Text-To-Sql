/**
 * Question rewriter + schema/value linker (diagram block 4).
 * Everything here is deterministic: token overlap with column concepts, plus
 * literal-to-value matching against sampled column values.
 */

const SYNONYMS = {
  mark: ['score', 'grade', 'result'],
  marks: ['scores', 'grades', 'results', 'score', 'grade', 'result'],
  score: ['mark', 'marks', 'grade'],
  scores: ['marks', 'grades'],
  grade: ['mark', 'marks', 'score'],
  grades: ['marks', 'scores'],
  student: ['pupil', 'learner'],
  students: ['pupils', 'learners'],
  name: ['called', 'named'],
  names: ['called'],
  internal: ['continuous', 'assessment', 'internals'],
  external: ['exam', 'examination', 'finals', 'final'],
  total: ['overall', 'combined', 'aggregate'],
  average: ['mean', 'avg'],
  salary: ['pay', 'wage', 'compensation'],
  price: ['cost'],
  amount: ['value'],
  quantity: ['qty', 'count'],
  date: ['day'],
  created: ['added'],
};

const RANKING = /\b(top|highest|best|most|largest|maximum|max|leading|lowest|worst|least|bottom|minimum|min|fewest|smallest)\b/;
const ASCENDING = /\b(lowest|worst|least|bottom|minimum|min|fewest|smallest)\b/;
const STOPWORDS = new Set([
  'show',
  'list',
  'find',
  'get',
  'give',
  'display',
  'who',
  'which',
  'what',
  'all',
  'the',
  'a',
  'an',
  'of',
  'with',
  'in',
  'on',
  'for',
  'and',
  'by',
  'from',
  'me',
  'please',
  'whose',
  'that',
  'are',
  'is',
  'was',
  'were',
]);

const COMPARATOR = /(above|over|greater than|more than|at least|higher than|below|under|less than|lower than|at most)\s+(-?\d+(?:\.\d+)?)/i;

export function words(value) {
  return String(value)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const singular = (token) => (token.endsWith('s') && token.length > 3 ? token.slice(0, -1) : token);

function conceptsFor(columnName) {
  const base = words(columnName);
  const set = new Set(base);
  for (const token of base) {
    for (const synonym of SYNONYMS[token] || []) set.add(synonym);
    for (const synonym of SYNONYMS[singular(token)] || []) set.add(synonym);
  }
  return [...set];
}

export function humanize(columnName) {
  return words(columnName)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(' ');
}

export function linkQuestion(question, schema) {
  const tokens = words(question).filter((token) => token.length > 1);
  const contentTokens = [...new Set(tokens)].filter((token) => !STOPWORDS.has(token));
  const lower = question.toLowerCase();

  /** token -> columns whose concepts it matched */
  const tokenMatches = new Map();
  const columnScore = new Map();

  for (const table of schema.tables) {
    for (const column of table.columns) {
      const concepts = conceptsFor(column.name);
      const conceptSet = new Set(concepts);
      let score = 0;
      for (const token of contentTokens) {
        let hit = 0;
        if (conceptSet.has(token)) hit = 3;
        else if (conceptSet.has(singular(token))) hit = 2.5;
        else if (token.length > 3 && concepts.some((c) => c.startsWith(token))) hit = 1.5;
        if (!hit) continue;
        score += hit;
        if (hit >= 1.5) {
          const key = `${table.name}.${column.name}`;
          if (!tokenMatches.has(token)) tokenMatches.set(token, new Map());
          tokenMatches.get(token).set(key, { table: table.name, column, score: hit });
        }
      }
      if (score > 0) columnScore.set(`${table.name}.${column.name}`, { table: table.name, column, score });
    }
  }

  // Literal -> sampled value matching ("students named Amit").
  const valueMatches = [];
  const quoted = [...question.matchAll(/"([^"]{1,40})"|'([^']{1,40})'/g)].map((m) => m[1] || m[2]);
  const bare = contentTokens.filter((token) => token.length > 2);
  const literals = [...new Set([...quoted, ...bare])];
  for (const table of schema.tables) {
    for (const column of table.columns) {
      if (!column.values?.length) continue;
      for (const literal of literals) {
        const hit = column.values.find((value) => value.toLowerCase() === literal.toLowerCase());
        if (!hit) continue;
        valueMatches.push({ table: table.name, column: column.name, value: hit });
        const key = `${table.name}.${column.name}`;
        const existing = columnScore.get(key);
        columnScore.set(key, { table: table.name, column, score: (existing?.score || 0) + 3 });
      }
    }
  }

  // Table selection: matched column weight + table-name overlap + value evidence.
  const tableScores = new Map();
  for (const table of schema.tables) {
    let score = 0;
    const tableWords = new Set(words(table.name));
    for (const token of contentTokens) {
      if (tableWords.has(token) || tableWords.has(singular(token))) score += 4;
    }
    for (const entry of columnScore.values()) {
      if (entry.table === table.name) score += entry.score;
    }
    for (const match of valueMatches) {
      if (match.table === table.name) score += 2;
    }
    tableScores.set(table.name, score);
  }

  const ranked = [...tableScores.entries()].sort((a, b) => b[1] - a[1]);
  const [tableName, tableScore] = ranked[0] || [null, 0];
  const table = schema.tables.find((candidate) => candidate.name === tableName) || null;

  const matchedColumns = table
    ? [...columnScore.values()].filter((entry) => entry.table === table.name).map((entry) => entry.column)
    : [];

  // A token matched by exactly one column resolves that column on its own.
  const uniqueColumns = new Set();
  for (const columns of tokenMatches.values()) {
    if (columns.size === 1) uniqueColumns.add([...columns.keys()][0]);
  }

  const thresholdMatch = lower.match(COMPARATOR);
  const comparison = thresholdMatch
    ? {
        operator: /(below|under|less than|lower than|at most)/.test(thresholdMatch[1]) ? '<' : '>',
        value: Number(thresholdMatch[2]),
      }
    : null;

  const ranking = RANKING.test(lower);
  const limitMatch = lower.match(/(?:top|first|best)\s+(\d+)/) || lower.match(/(\d+)\s+(?:students|records|rows|results)/);
  const limit = limitMatch ? Math.min(Number(limitMatch[1]), 50) : ranking ? 3 : 10;

  const tokenMatchesView = new Map(
    [...tokenMatches.entries()].map(([token, columns]) => [token, [...columns.values()]]),
  );

  const measure = pickMeasure({
    tableName,
    uniqueColumns,
    comparison,
    matchedColumns,
    ranking,
  });

  return {
    table,
    tableScore,
    tokens: contentTokens,
    tokenMatches: tokenMatchesView,
    uniqueColumns,
    matchedColumns,
    valueMatches,
    comparison,
    ranking,
    descending: !ASCENDING.test(lower),
    limit,
    measure,
    rewrite: rewriteQuestion(question, tokenMatchesView),
    linkerConfidence: Math.min(1, tableScore / 12),
  };
}

function pickMeasure({ tableName, uniqueColumns, comparison, matchedColumns, ranking }) {
  const key = (column) => `${tableName}.${column.name}`;
  const uniqueMatched = matchedColumns.filter((column) => uniqueColumns.has(key(column)));

  if (comparison) {
    const target = uniqueMatched.find((column) => column.numeric) || matchedColumns.find((column) => column.numeric);
    if (target) return target;
  }
  const numericUnique = uniqueMatched.find((column) => column.numeric);
  if (numericUnique) return numericUnique;
  if (ranking && matchedColumns.filter((column) => column.numeric).length === 1) {
    return matchedColumns.find((column) => column.numeric);
  }
  return null;
}

function rewriteQuestion(question, tokenMatches) {
  let rewritten = question.trim();
  for (const [token, columns] of tokenMatches) {
    if (token.length < 3) continue;
    const names = columns.map((entry) => entry.column.name);
    const replacement = names.length === 1 ? names[0] : `[${names.join(' | ')}]`;
    rewritten = rewritten.replace(new RegExp(`\\b${token}\\b`, 'gi'), replacement);
  }
  return rewritten;
}
