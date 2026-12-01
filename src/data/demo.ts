export type DbId = 'postgresql' | 'mysql' | 'mongodb';

export type DatabaseOption = {
  id: DbId;
  name: string;
  hint: string;
  accent: string;
};

export const databaseOptions: DatabaseOption[] = [
  { id: 'postgresql', name: 'PostgreSQL', hint: 'Relational · SQL', accent: '#5c93ff' },
  { id: 'mysql', name: 'MySQL', hint: 'Relational · SQL', accent: '#22d3ee' },
  { id: 'mongodb', name: 'MongoDB', hint: 'Document · NoSQL', accent: '#a78bfa' },
];

export type Column = { name: string; type: string; note: string };

export const studentsSchema: Column[] = [
  { name: 'id', type: 'uuid', note: 'Primary key' },
  { name: 'name', type: 'text', note: 'Student name' },
  { name: 'internal_marks', type: 'integer', note: 'Continuous assessment' },
  { name: 'external_marks', type: 'integer', note: 'Final examination' },
  { name: 'total_marks', type: 'integer', note: 'Weighted total' },
];

export type MetricId = 'internal' | 'external' | 'total' | 'average' | 'external_over_80';

export type Interpretation = {
  id: MetricId;
  label: string;
  hint: string;
  field: string;
};

export const interpretations: Record<MetricId, Interpretation> = {
  internal: {
    id: 'internal',
    label: 'Internal Marks',
    hint: 'Continuous assessment only',
    field: 'internal_marks',
  },
  external: {
    id: 'external',
    label: 'External Marks',
    hint: 'Final examination only',
    field: 'external_marks',
  },
  total: {
    id: 'total',
    label: 'Total Marks',
    hint: 'Weighted final total',
    field: 'total_marks',
  },
  average: {
    id: 'average',
    label: 'Average of both',
    hint: 'Mean of internal and external',
    field: '(internal_marks + external_marks) / 2',
  },
  external_over_80: {
    id: 'external_over_80',
    label: 'External marks above 80',
    hint: 'Filtered by a threshold',
    field: 'external_marks',
  },
};

export type DemoQuestion = {
  id: string;
  text: string;
  detector: string;
  interpretationIds: MetricId[];
  ambiguityNote: string;
  clarifyPrompt: string;
};

export const demoQuestions: DemoQuestion[] = [
  {
    id: 'highest-marks',
    text: 'Show students with the highest marks.',
    detector: '3 interpretations detected — “marks” maps to three different columns.',
    interpretationIds: ['internal', 'external', 'total'],
    ambiguityNote:
      '“Marks” could refer to internal assessment, the final examination or the weighted total. Each produces a different ranking.',
    clarifyPrompt: 'Which marks do you want to compare?',
  },
  {
    id: 'top-performing',
    text: 'Find the top-performing students.',
    detector: '2 interpretations detected — “top-performing” has no single definition.',
    interpretationIds: ['total', 'average'],
    ambiguityNote:
      'Ranking by stored total marks and ranking by the average of internal and external marks are both defensible readings.',
    clarifyPrompt: 'What does “top-performing” mean to you?',
  },
  {
    id: 'external-above-80',
    text: 'List students who scored above 80 in external marks.',
    detector: '1 interpretation — explicit column and threshold found.',
    interpretationIds: ['external_over_80'],
    ambiguityNote: 'The question names the column and the threshold, so no clarification is required.',
    clarifyPrompt: '',
  },
];

export const exampleQuestion = demoQuestions[0].text;

/** Maps free-text input onto one of the prepared sample scenarios. */
export function matchScenario(input: string): DemoQuestion {
  const text = input.toLowerCase();
  const explicitThreshold = /(above|greater|more than|over|exceed)/.test(text);
  const namedColumn = /(external|internal|exam)/.test(text);

  if (explicitThreshold && namedColumn) return demoQuestions[2];
  if (/(top|best|perform|average|mean)/.test(text)) return demoQuestions[1];
  return demoQuestions[0];
}

type QueryResult = { columns: string[]; rows: string[][] };

type MetricData = {
  defaultLimit: number;
  orderBy: string;
  result: QueryResult;
  note: string;
};

const students = [
  { name: 'Rahul', internal: 91, external: 94, total: 95 },
  { name: 'Priya', internal: 96, external: 88, total: 92 },
  { name: 'Amit', internal: 82, external: 96, total: 89 },
  { name: 'Neha', internal: 88, external: 85, total: 86 },
  { name: 'Karan', internal: 74, external: 91, total: 83 },
  { name: 'Sara', internal: 79, external: 76, total: 78 },
];

function topBy(key: 'internal' | 'external' | 'total', limit = 3): string[][] {
  return [...students]
    .sort((a, b) => b[key] - a[key])
    .slice(0, limit)
    .map((s) => [s.name, String(s[key])]);
}

function topByAverage(limit = 3): string[][] {
  return [...students]
    .sort((a, b) => (b.internal + b.external) / 2 - (a.internal + a.external) / 2)
    .slice(0, limit)
    .map((s) => [s.name, ((s.internal + s.external) / 2).toFixed(1)]);
}

const metricData: Record<MetricId, MetricData> = {
  internal: {
    defaultLimit: 3,
    orderBy: 'internal_marks',
    note: 'Ranks by continuous-assessment marks only.',
    result: { columns: ['name', 'internal_marks'], rows: topBy('internal') },
  },
  external: {
    defaultLimit: 3,
    orderBy: 'external_marks',
    note: 'Ranks by final-examination marks only.',
    result: { columns: ['name', 'external_marks'], rows: topBy('external') },
  },
  total: {
    defaultLimit: 3,
    orderBy: 'total_marks',
    note: 'Ranks by the stored weighted total.',
    result: { columns: ['name', 'total_marks'], rows: topBy('total') },
  },
  average: {
    defaultLimit: 3,
    orderBy: 'average_marks',
    note: 'Computes the mean of internal and external marks, then ranks.',
    result: { columns: ['name', 'average_marks'], rows: topByAverage() },
  },
  external_over_80: {
    defaultLimit: 10,
    orderBy: 'external_marks',
    note: 'Filters on an explicit threshold instead of ranking an undefined metric.',
    result: {
      columns: ['name', 'external_marks'],
      rows: [...students]
        .filter((s) => s.external > 80)
        .sort((a, b) => b.external - a.external)
        .map((s) => [s.name, String(s.external)]),
    },
  },
};

export type GeneratedQuery = {
  language: 'sql' | 'mongodb';
  code: string;
  explanation: string;
};

const identifiers: Record<DbId, (name: string) => string> = {
  postgresql: (name) => `"${name}"`,
  mysql: (name) => `\`${name}\``,
  mongodb: (name) => name,
};

export function buildQuery(db: DbId, metric: MetricId): GeneratedQuery {
  const data = metricData[metric];
  const quoted = identifiers[db];
  const limit = data.defaultLimit;

  if (metric === 'external_over_80') {
    if (db === 'mongodb') {
      return {
        language: 'mongodb',
        code: `db.students.find(\n  { external_marks: { $gt: 80 } },\n  { name: 1, external_marks: 1, _id: 0 }\n).sort({ external_marks: -1 })`,
        explanation: 'A filter maps directly onto a MongoDB query predicate; no clarification was needed.',
      };
    }
    const table = quoted('students');
    const name = quoted('name');
    const external = quoted('external_marks');
    return {
      language: 'sql',
      code: `SELECT ${name}, ${external}\nFROM ${table}\nWHERE ${external} > 80\nORDER BY ${external} DESC;`,
      explanation: 'The explicit column and threshold translate straight into a WHERE clause.',
    };
  }

  if (metric === 'average') {
    if (db === 'mongodb') {
      return {
        language: 'mongodb',
        code: `db.students.aggregate([\n  { $addFields: {\n      average_marks: {\n        $divide: [\n          { $add: ["$internal_marks", "$external_marks"] },\n          2\n        ]\n      }\n  } },\n  { $sort: { average_marks: -1 } },\n  { $limit: ${limit} },\n  { $project: { _id: 0, name: 1, average_marks: 1 } }\n])`,
        explanation: 'A computed field needs an aggregation pipeline rather than a plain find.',
      };
    }
    const avgExpr =
      db === 'postgresql'
        ? `ROUND((${quoted('internal_marks')} + ${quoted('external_marks')}) / 2.0, 1)`
        : `ROUND((${quoted('internal_marks')} + ${quoted('external_marks')}) / 2, 1)`;
    return {
      language: 'sql',
      code: `SELECT ${quoted('name')},\n       ${avgExpr} AS ${quoted('average_marks')}\nFROM ${quoted('students')}\nORDER BY ${quoted('average_marks')} DESC\nLIMIT ${limit};`,
      explanation: 'The computed average is aliased and used as the ordering key.',
    };
  }

  if (db === 'mongodb') {
    return {
      language: 'mongodb',
      code: `db.students.find(\n  {},\n  { name: 1, ${data.orderBy}: 1, _id: 0 }\n).sort({ ${data.orderBy}: -1 }).limit(${limit})`,
      explanation: `Projection limits the payload to name and ${data.orderBy}, sorted descending with a limit.`,
    };
  }

  return {
    language: 'sql',
    code: `SELECT ${quoted('name')}, ${quoted(data.orderBy)}\nFROM ${quoted('students')}\nORDER BY ${quoted(data.orderBy)} DESC\nLIMIT ${limit};`,
    explanation: `The resolved intent fixes the metric to ${data.orderBy}, so the ORDER BY clause is unambiguous.`,
  };
}

export function resultFor(metric: MetricId): QueryResult {
  return metricData[metric].result;
}

export function noteFor(metric: MetricId): string {
  return metricData[metric].note;
}
