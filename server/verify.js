const WEIGHTS = {
  guard: 0.35,
  executed: 0.3,
  rows: 0.15,
  coverage: 0.15,
  clean: 0.05,
};

/** Deterministic half of the verifier: structural evidence, no model involved. */
export function ruleScore({ guardOk, executed, rowCount, coverage, truncated }) {
  let score = 0;
  if (guardOk) score += WEIGHTS.guard;
  if (executed) score += WEIGHTS.executed;
  if (rowCount > 0) score += WEIGHTS.rows;
  score += WEIGHTS.coverage * Math.max(0, Math.min(1, coverage));
  if (!truncated) score += WEIGHTS.clean;
  return Math.round(score * 1000) / 1000;
}

/** Fuses the model judgement with execution evidence, model half capped at half the score. */
export function fuse(rule, judge) {
  if (!judge) return { score: rule, source: 'rules' };
  return { score: Math.round((rule * 0.5 + judge.score * 0.5) * 1000) / 1000, source: 'rules+model' };
}
