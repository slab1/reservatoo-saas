/**
 * Client-side alerting rules engine for the Post-Launch Monitoring dashboard.
 *
 * Pure and side-effect free: `evaluateRules` takes a metric snapshot plus the
 * configured rules and returns the alerts that should fire. Persistence,
 * toasts and history are owned by the page.
 */

export type AlertMetric =
  | 'errorRate'
  | 'dbLatency'
  | 'errorsLastHour'
  | 'memoryUsage'
  | 'avgLoadTime';

export type AlertSeverity = 'warning' | 'critical';

export type AlertComparator = 'gt' | 'lt';

export interface AlertRule {
  id: string;
  label: string;
  metric: AlertMetric;
  comparator: AlertComparator;
  threshold: number;
  severity: AlertSeverity;
  enabled: boolean;
  unit: string;
}

export interface MetricSnapshot {
  errorRate: number;
  dbLatency: number;
  errorsLastHour: number;
  memoryUsage: number;
  avgLoadTime: number;
}

export interface TriggeredAlert {
  ruleId: string;
  label: string;
  metric: AlertMetric;
  value: number;
  threshold: number;
  comparator: AlertComparator;
  severity: AlertSeverity;
  unit: string;
  timestamp: number;
  message: string;
}

export const METRIC_LABELS: Record<AlertMetric, string> = {
  errorRate: 'Error Rate',
  dbLatency: 'DB Latency',
  errorsLastHour: 'Errors (last hour)',
  memoryUsage: 'Memory Usage',
  avgLoadTime: 'Avg Page Load',
};

export const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: 'error-rate-critical',
    label: 'Error rate critical',
    metric: 'errorRate',
    comparator: 'gt',
    threshold: 1,
    severity: 'critical',
    enabled: true,
    unit: '%',
  },
  {
    id: 'error-rate-warning',
    label: 'Error rate elevated',
    metric: 'errorRate',
    comparator: 'gt',
    threshold: 0.5,
    severity: 'warning',
    enabled: true,
    unit: '%',
  },
  {
    id: 'db-latency-critical',
    label: 'Database latency critical',
    metric: 'dbLatency',
    comparator: 'gt',
    threshold: 1500,
    severity: 'critical',
    enabled: true,
    unit: 'ms',
  },
  {
    id: 'db-latency-warning',
    label: 'Database latency elevated',
    metric: 'dbLatency',
    comparator: 'gt',
    threshold: 500,
    severity: 'warning',
    enabled: true,
    unit: 'ms',
  },
  {
    id: 'errors-last-hour',
    label: 'Too many errors in the last hour',
    metric: 'errorsLastHour',
    comparator: 'gt',
    threshold: 10,
    severity: 'critical',
    enabled: true,
    unit: '',
  },
  {
    id: 'memory-usage',
    label: 'High memory usage',
    metric: 'memoryUsage',
    comparator: 'gt',
    threshold: 85,
    severity: 'warning',
    enabled: true,
    unit: '%',
  },
  {
    id: 'avg-load-time',
    label: 'Slow average page load',
    metric: 'avgLoadTime',
    comparator: 'gt',
    threshold: 3000,
    severity: 'warning',
    enabled: true,
    unit: 'ms',
  },
];

/** Default per-rule cooldown so a 30s refresh loop doesn't spam the same alert. */
export const DEFAULT_COOLDOWN_MS = 5 * 60 * 1000;

const STORAGE_KEY = 'reservatoo.alert-rules.v1';

function breaches(value: number, comparator: AlertComparator, threshold: number): boolean {
  return comparator === 'gt' ? value > threshold : value < threshold;
}

export function formatAlertMessage(rule: AlertRule, value: number): string {
  const direction = rule.comparator === 'gt' ? 'above' : 'below';
  return `${METRIC_LABELS[rule.metric]} is ${value}${rule.unit} — ${direction} the ${rule.threshold}${rule.unit} threshold.`;
}

/**
 * Evaluate every enabled rule against a snapshot.
 * `lastFiredAt` maps rule id -> timestamp of the last time it fired; rules
 * still inside their cooldown window are skipped.
 */
export function evaluateRules(
  snapshot: MetricSnapshot,
  rules: AlertRule[],
  lastFiredAt: Record<string, number> = {},
  now: number = Date.now(),
  cooldownMs: number = DEFAULT_COOLDOWN_MS,
): TriggeredAlert[] {
  const triggered: TriggeredAlert[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;

    const value = snapshot[rule.metric];
    if (typeof value !== 'number' || Number.isNaN(value)) continue;
    if (!breaches(value, rule.comparator, rule.threshold)) continue;

    const last = lastFiredAt[rule.id];
    if (typeof last === 'number' && now - last < cooldownMs) continue;

    triggered.push({
      ruleId: rule.id,
      label: rule.label,
      metric: rule.metric,
      value,
      threshold: rule.threshold,
      comparator: rule.comparator,
      severity: rule.severity,
      unit: rule.unit,
      timestamp: now,
      message: formatAlertMessage(rule, value),
    });
  }

  // Critical first so the banner leads with the worst.
  return triggered.sort((a, b) =>
    a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1,
  );
}

/** Rules that are currently breaching, ignoring cooldown — used for the live banner. */
export function activeBreaches(snapshot: MetricSnapshot, rules: AlertRule[]): TriggeredAlert[] {
  return evaluateRules(snapshot, rules, {}, Date.now(), 0);
}

export function loadAlertRules(): AlertRule[] {
  if (typeof window === 'undefined') return DEFAULT_ALERT_RULES;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ALERT_RULES;

    const stored = JSON.parse(raw) as Partial<AlertRule>[];
    if (!Array.isArray(stored)) return DEFAULT_ALERT_RULES;

    // Merge onto defaults so new rules appear and removed ones disappear.
    return DEFAULT_ALERT_RULES.map((base) => {
      const override = stored.find((r) => r.id === base.id);
      if (!override) return base;
      return {
        ...base,
        threshold:
          typeof override.threshold === 'number' && !Number.isNaN(override.threshold)
            ? override.threshold
            : base.threshold,
        enabled: typeof override.enabled === 'boolean' ? override.enabled : base.enabled,
      };
    });
  } catch {
    return DEFAULT_ALERT_RULES;
  }
}

export function saveAlertRules(rules: AlertRule[]): void {
  if (typeof window === 'undefined') return;
  try {
    const minimal = rules.map(({ id, threshold, enabled }) => ({ id, threshold, enabled }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(minimal));
  } catch {
    // Storage may be unavailable (private mode) — thresholds simply don't persist.
  }
}

export function resetAlertRules(): AlertRule[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return DEFAULT_ALERT_RULES.map((r) => ({ ...r }));
}