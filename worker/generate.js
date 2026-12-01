import { config } from './config.js';
import { chatJSON, llmAvailable } from './llm.js';
import { humanize } from './link.js';

const DIALECT_QUOTES = {
  postgresql: (name) => `"${String(name).replace(/"/g, '""')}"`,
  mysql: (name) => `\`${String(name).replace(/`/g, '``')}\``,
};

const MONGO_OPERATORS = { '>': '$gt', '>=': '$gte', '<': '$lt', '<=': '$lte', '=': '$eq' };

const sqlLiteral = (column, value) => {
  if (column.numeric && Number.isFinite(Number(value))) return String(Number(value));
  return `'${String(value).replace(/'/g, "''")}'`;
};

/** Turns the linked question into an explicit query plan (the rule path). */
export function planQuery({ table, measure, question, link }) {
  const labelColumns = table.columns
    .filter((column) => column.text && !column.name.endsWith('_id') && !column.name.endsWith('id'))
    .slice(0, 2);
  const selectColumns =
    measure && !labelColumns.some((column) => column.name === measure.name) ? [...labelColumns, measure] : labelColumns;

  const seenFilters = new Set();
  const valueFilters = [];
  for (const match of link.valueMatches || []) {
    if (match.table !== table.name) continue;
    const column = table.columns.find((candidate) => candidate.name === match.column);
    if (!column) continue;
    const key = `${column.name}:${match.value}`;
    if (seenFilters.has(key)) continue;
    seenFilters.add(key);
    valueFilters.push({ column, value: match.value });
  }

  const threshold =
    link.comparison && measure && measure.numeric
      ? { column: measure, operator: link.comparison.operator, value: link.comparison.value }
      : null;

  return {
    table,
    measure,
    selectColumns: selectColumns.length ? selectColumns : table.columns.slice(0, 2),
    valueFilters,
    threshold,
    orderBy: measure,
    descending: link.descending,
    limit: link.limit,
    question,
  };
}

export function compileSql(plan) {
  return compileDialect(plan, 'postgresql');
}

/** Renders the same plan as a MongoDB find() call instead of SQL. */
export function renderMongo(plan) {
  const { table, selectColumns, valueFilters = [], threshold, orderBy, descending, limit } = plan;
  const projection = [...selectColumns.map((column) => `${column.name}: 1`), '_id: 0'].join(', ');
  const clauses = valueFilters.map((filter) => {
    const val =
      filter.column.numeric && Number.isFinite(Number(filter.value))
        ? Number(filter.value)
        : JSON.stringify(filter.value);
    return `${filter.column.name}: ${val}`;
  });
  if (threshold) {
    clauses.push(`${threshold.column.name}: { ${MONGO_OPERATORS[threshold.operator] || '$eq'}: ${threshold.value} }`);
  }
  const filter = clauses.length ? `{ ${clauses.join(', ')} }` : '{}';
  const sort = orderBy ? `.sort({ ${orderBy.name}: ${descending ? -1 : 1} })` : '';
  return `db.${table.name}.find(\n  ${filter},\n  { ${projection} }\n)${sort}.limit(${limit})`;
}

/** Compiles the plan into the requested dialect for display. */
export function compileDialect(plan, dialect) {
  if (dialect === 'mongodb') return renderMongo(plan);
  const quote = DIALECT_QUOTES[dialect] || DIALECT_QUOTES.postgresql;
  const { table, selectColumns, valueFilters = [], threshold, orderBy, descending, limit } = plan;
  const columns = selectColumns.map((column) => quote(column.name)).join(', ');
  const lines = [`SELECT ${columns}`, `FROM ${quote(table.name)}`];
  const where = valueFilters.map((filter) => `${quote(filter.column.name)} = ${sqlLiteral(filter.column, filter.value)}`);
  if (threshold) where.push(`${quote(threshold.column.name)} ${threshold.operator} ${threshold.value}`);
  if (where.length) lines.push(`WHERE ${where.join(' AND ')}`);
  if (orderBy) lines.push(`ORDER BY ${quote(orderBy.name)} ${descending ? 'DESC' : 'ASC'}`);
  lines.push(`LIMIT ${limit}`);
  return `${lines.join('\n')};`;
}

export function explainSql(plan) {
  const parts = [`Reads ${plan.table.name}`];
  for (const filter of plan.valueFilters || []) {
    parts.push(`filters ${filter.column.name} = ${sqlLiteral(filter.column, filter.value)}`);
  }
  if (plan.threshold) {
    parts.push(`filters ${plan.threshold.column.name} ${plan.threshold.operator} ${plan.threshold.value}`);
  }
  if (plan.orderBy) {
    parts.push(`ranks by ${plan.orderBy.name} ${plan.descending ? 'descending' : 'ascending'}`);
  }
  parts.push(`returns at most ${plan.limit} rows`);
  return `${parts.join(', ')}.`;
}

function schemaPrompt(state, table) {
  return state.tables
    .map((candidate) => {
      const columns = candidate.columns.map((column) => `  ${column.name} ${column.type}`).join('\n');
      return `TABLE ${candidate.name}${candidate.name === table.name ? ' (linked)' : ''}\n${columns}`;
    })
    .join('\n\n');
}

/** ML-1: the generator. One model call, two candidates, JSON only. */
export async function modelCandidates({ question, state, plan, ambiguity }) {
  if (!llmAvailable()) return { candidates: [], error: null };

  const interpretation = plan.measure
    ? `Resolved measure: ${plan.table.name}.${plan.measure.name} (${humanize(plan.measure.name)}).`
    : 'No measure resolved.';

  const system =
    'You generate PostgreSQL SELECT statements for a natural-language data analyst. ' +
    'Reply with JSON only: {"candidates":[{"sql":"...","explanation":"..."}]}. ' +
    'Rules: exactly 2 candidates, one statement each, SELECT or WITH only, no semicolons, ' +
    'quote identifiers, no data-changing statements, always include LIMIT, ' +
    'prefer explicit columns over SELECT *.';

  const user = [
    `Question: ${question}`,
    '',
    schemaPrompt(state, plan.table),
    '',
    interpretation,
    plan.valueFilters?.length
      ? `Value filters: ${plan.valueFilters.map((f) => `${plan.table.name}.${f.column.name} = ${sqlLiteral(f.column, f.value)}`).join(', ')}.`
      : 'No value filters.',
    plan.threshold
      ? `Threshold: ${plan.table.name}.${plan.threshold.column.name} ${plan.threshold.operator} ${plan.threshold.value}.`
      : 'No threshold.',
    plan.orderBy
      ? `Ordering: ${plan.orderBy.name} ${plan.descending ? 'DESC' : 'ASC'}.`
      : 'No ordering required.',
    `Row limit: ${Math.min(plan.limit, config.maxRows)}.`,
    ambiguity?.ambiguous ? `Clarified from options: ${ambiguity.options.map((option) => option.field).join(', ')}.` : '',
    '',
    'Return JSON only.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const parsed = await chatJSON({ system, user, timeoutMs: config.modelTimeoutMs });
    const list = Array.isArray(parsed?.candidates) ? parsed.candidates : [];
    return {
      candidates: list
        .filter((candidate) => typeof candidate?.sql === 'string' && candidate.sql.trim())
        .slice(0, 2)
        .map((candidate) => ({
          sql: candidate.sql.trim().replace(/;\s*$/, ''),
          explanation: typeof candidate.explanation === 'string' ? candidate.explanation : '',
        })),
      error: null,
    };
  } catch (error) {
    return { candidates: [], error: String(error.message || error) };
  }
}

/** ML-2: the verifier's model half. Scores how well a statement answers the question. */
export async function modelJudge({ question, sql, columns, sampleRows, rowCount }) {
  if (!llmAvailable()) return null;
  const system =
    'You verify SQL against a user question. Reply with JSON only: ' +
    '{"score":0..1,"reason":"one short sentence"}. Score how well the statement answers the question ' +
    'using the columns and sample rows. Do not invent facts.';
  const user = [
    `Question: ${question}`,
    `SQL: ${sql}`,
    `Returned columns: ${columns.join(', ') || 'none'}`,
    `Row count: ${rowCount}`,
    `Sample rows: ${JSON.stringify(sampleRows.slice(0, 3))}`,
    'Return JSON only.',
  ].join('\n');
  try {
    const parsed = await chatJSON({ system, user, timeoutMs: config.modelTimeoutMs });
    const score = Number(parsed?.score);
    if (!Number.isFinite(score)) return null;
    return { score: Math.max(0, Math.min(1, score)), reason: String(parsed?.reason || '').slice(0, 240) };
  } catch {
    return null;
  }
}
