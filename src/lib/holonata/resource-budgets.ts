export interface ResourceBudget {
  maxDepth: number;
  maxRecords: number;
  maxBytes: number;
  maxMillis: number;
}

export interface ResourceDemand {
  depth: number;
  records: number;
  bytes: number;
  millis: number;
}

function withinLimit(value: number, limit: number, integer: boolean): boolean {
  const valid = integer ? Number.isSafeInteger : Number.isFinite;
  return valid(value) && valid(limit) && value >= 0 && value <= limit;
}

export function admit(budget: ResourceBudget, demand: ResourceDemand): boolean {
  return (
    withinLimit(demand.depth, budget.maxDepth, true) &&
    withinLimit(demand.records, budget.maxRecords, true) &&
    withinLimit(demand.bytes, budget.maxBytes, true) &&
    withinLimit(demand.millis, budget.maxMillis, false)
  );
}
