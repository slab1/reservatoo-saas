import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Bug,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  FileText,
  Info,
  List,
  Terminal,
  Wrench,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

/* ------------------------------------------------------------------ */
/* Verbatim code blocks (content from docs/admin/database-ops.md)      */
/* ------------------------------------------------------------------ */

const DUMP_SCHEMA = `cd /tmp/opencode/reservatoo-saas && set -a && . ./.env && set +a
URL="https://\${VITE_SUPABASE_URL#https://}"; URL="\${URL%/}"
curl "$URL/rest/v1/" -H "Accept: application/openapi+json" > /tmp/opencode/live-spec.json
# Parse to a table/column map:
python3 - <<'EOF'
import json
spec = json.load(open('/tmp/opencode/live-spec.json'))
live = {name: {c: p.get('format') for c, p in d.get('properties', {}).items()}
        for name, d in spec['definitions'].items()}
json.dump(live, open('/tmp/opencode/live-schema.json', 'w'), indent=1)
print(len(live), 'tables')
EOF`;

const PROBE_RPC = `curl -s -w "\\nHTTP %{http_code}\\n" -X POST "$URL/rest/v1/rpc/{function_name}" \\
  -H "apikey: $VITE_SUPABASE_ANON_KEY" -H "Content-Type: application/json" \\
  -d '{"arg_name": "value"}'`;

const REAL_IDS = `restaurant: 401b73e6-1e70-462d-98c8-ca27f65153d5
location:   cd4ce971-6100-4bfb-9c27-82198503ce30
chef:       0c6c0c65-e7e5-47ef-81b1-2609b98ea229`;

const AUDIT_MIGRATIONS = `# Extract repo tables:
grep -h "CREATE TABLE" supabase/migrations/*.sql | grep -oP 'public\\.\\w+' | sort -u > /tmp/opencode/repo-tables.txt
# Cross-reference script: /tmp/opencode/audit-schema-refs.py
# (extracts CREATE TABLE / CREATE FUNCTION / trigger names from migrations,
#  cross-refs against /tmp/opencode/live-schema.json)`;

const BUILD_TEST = `npm run build          # ~3 min; "Unknown input options" + chunk-size lines are warnings, not errors
NODE_OPTIONS=--max-old-space-size=2048 npx jest --runInBand --no-cache   # 16 suites / 102 tests`;

const GIT_PUSH = `git remote set-url origin "https://\${GITHUB_PAT}@github.com/slab1/reservatoo-saas.git"
git push origin main
git remote set-url origin "https://github.com/slab1/reservatoo-saas.git"`;

const DROP_OVERLOADS = `DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN ('fn_a', 'fn_b')
  LOOP
    EXECUTE 'DROP FUNCTION ' || r.sig;
  END LOOP;
END $$;`;

const GRANT_EXECUTE = `GRANT EXECUTE ON FUNCTION public.fn_a(uuid) TO anon, authenticated, service_role;`;

const GRANT_ALL_OVERLOADS = `DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'fn_a'
  LOOP
    EXECUTE 'GRANT EXECUTE ON FUNCTION ' || r.sig || ' TO anon, authenticated, service_role';
  END LOOP;
END $$;`;

const DUMP_FUNCS = `SELECT p.proname, pg_get_functiondef(p.oid) AS def
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN ('fn_a', 'fn_b')
ORDER BY p.proname;`;

/* ------------------------------------------------------------------ */
/* Small presentational helpers                                        */
/* ------------------------------------------------------------------ */

const Mono = ({ children }: { children: React.ReactNode }) => (
  <code className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-xs font-mono text-slate-800 break-words">
    {children}
  </code>
);

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed');
    }
  };

  return (
    <div className="relative group">
      <pre className="bg-slate-950 text-slate-100 rounded-lg p-4 pr-12 overflow-x-auto font-mono text-sm leading-relaxed">
        {code}
      </pre>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        className="absolute top-2 right-2 h-7 w-7 bg-slate-800/70 hover:bg-slate-700 text-slate-200 hover:text-white opacity-70 group-hover:opacity-100 transition-opacity"
        onClick={copy}
        aria-label={label ? `Copy ${label}` : 'Copy code'}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
      </Button>
    </div>
  );
}

const FIXED_BADGE = (
  <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200 text-[10px] font-bold uppercase tracking-wider shrink-0">
    Fixed
  </span>
);

function SectionCard({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28">
      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg text-slate-900">{title}</CardTitle>
              {description && <CardDescription>{description}</CardDescription>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-5 md:p-6 space-y-5">{children}</CardContent>
      </Card>
    </section>
  );
}

function SubBlock({
  title,
  icon: Icon,
  badge,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b bg-slate-50/60">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-slate-500" />}
          {title}
        </h3>
        {badge}
      </div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}

type AlertTone = 'symptom' | 'cause' | 'fix' | 'verify' | 'note';

const ALERT_TONES: Record<AlertTone, string> = {
  symptom: 'bg-amber-50/70 border-amber-200 [&>svg]:text-amber-600',
  cause: 'bg-red-50/70 border-red-200 [&>svg]:text-red-600',
  fix: 'bg-emerald-50/70 border-emerald-200 [&>svg]:text-emerald-600',
  verify: 'bg-sky-50/70 border-sky-200 [&>svg]:text-sky-600',
  note: 'bg-slate-50 border-slate-200 [&>svg]:text-slate-500',
};

function StatusAlert({
  icon: Icon,
  title,
  tone,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tone: AlertTone;
  children: React.ReactNode;
}) {
  return (
    <Alert className={ALERT_TONES[tone]}>
      <Icon className="h-4 w-4" />
      <AlertTitle className="text-sm font-bold text-slate-900">{title}</AlertTitle>
      <AlertDescription className="text-sm text-slate-600 leading-relaxed">
        {children}
      </AlertDescription>
    </Alert>
  );
}

/* ------------------------------------------------------------------ */
/* Section metadata                                                    */
/* ------------------------------------------------------------------ */

const SECTIONS = [
  { id: 'architecture', label: 'Architecture Facts' },
  { id: 'issues', label: 'Critical Issues' },
  { id: 'diagnostics', label: 'Diagnostic Toolkit' },
  { id: 'sql-patterns', label: 'SQL Fix Patterns' },
  { id: 'reference-files', label: 'Reference Files' },
  { id: 'gotchas', label: 'Key Gotchas' },
];

const ARCHITECTURE_FACTS: Array<{ fact: string; detail: React.ReactNode }> = [
  {
    fact: 'Live project',
    detail: <Mono>reewcfpjlnufktvahtii.supabase.co</Mono>,
  },
  {
    fact: 'DB management',
    detail: (
      <>
        <strong>Dashboard SQL editor only</strong> — no psql / no Supabase CLI on the dev box
      </>
    ),
  },
  {
    fact: 'Schema source',
    detail: (
      <>
        Live DB is the source of truth. Repo reference: <Mono>supabase/live-schema.sql</Mono> (105
        tables, generated from the PostgREST spec)
      </>
    ),
  },
  {
    fact: 'Repo migrations',
    detail: (
      <>
        44 files — applied-fixes only. <strong>Do NOT run them against live</strong> (they diverge;
        some would re-break the app)
      </>
    ),
  },
  {
    fact: 'Keys',
    detail: (
      <>
        <Mono>.env</Mono>: <Mono>VITE_SUPABASE_ANON_KEY</Mono> (client, RLS-bound) +{' '}
        <Mono>SUPABASE_SECRET_KEY</Mono> (service role, bypasses RLS)
      </>
    ),
  },
  {
    fact: 'Email confirmation',
    detail: (
      <>
        DISABLED — signup returns <Mono>access_token</Mono> immediately
      </>
    ),
  },
  {
    fact: 'Roles schema',
    detail: (
      <>
        <Mono>roles.id</Mono> is <strong>TEXT</strong> ('customer','admin','superadmin'...) with a{' '}
        <Mono>name</Mono> column — NOT BIGINT 1-7
      </>
    ),
  },
];

const DIVERGENCES: React.ReactNode[] = [
  <>
    <Mono>roles</Mono>: repo BIGINT 1-7 + <Mono>role</Mono> column; live TEXT ids +{' '}
    <Mono>name</Mono> column
  </>,
  <>
    5 repo tables <strong>missing live</strong> (verified unused by the app — intentionally
    absent): <Mono>chef_access_logs</Mono>, <Mono>partner_restaurants</Mono>,{' '}
    <Mono>subscription_transactions</Mono>, <Mono>time_slots</Mono>, <Mono>user_preferences</Mono>
  </>,
  <>
    <Mono>restaurant_locations.address</Mono> is <strong>jsonb</strong> live (app type:{' '}
    <Mono>string | RestaurantLocationAddress | Json</Mono>)
  </>,
  <>
    <Mono>restaurant_settings</Mono> is a <strong>KV store</strong> (
    <Mono>setting_key</Mono>/<Mono>setting_value</Mono>) — no <Mono>default_seating_duration</Mono>{' '}
    column
  </>,
  <>
    <Mono>restaurant_appearance_settings</Mono> has <Mono>theme</Mono> (jsonb), not{' '}
    <Mono>primary_color</Mono>
  </>,
  <>
    Regional tables are <Mono>regional_plan_features</Mono> / <Mono>regional_plan_pricing</Mono>{' '}
    (not <Mono>regional_features</Mono>/<Mono>regional_pricing</Mono>)
  </>,
];

const RPC_FIXES: Array<{ fn: React.ReactNode; error: string; fix: React.ReactNode }> = [
  {
    fn: (
      <>
        <Mono>get_restaurant_location_details</Mono> ⚠️ <strong>app-facing</strong> (
        <Mono>src/api/location.ts:76</Mono>)
      </>
    ),
    error: '42804 jsonb≠text col 3',
    fix: (
      <>
        <Mono>address</Mono> is <strong>jsonb</strong> live; dropped <Mono>partner_restaurants</Mono>{' '}
        join (missing live); <Mono>COALESCE(zip, zip_code)</Mono> /{' '}
        <Mono>COALESCE(phone, phone_number)</Mono>; role + admin access checks
      </>
    ),
  },
  {
    fn: <Mono>find_available_time_slots</Mono>,
    error: '55000 "restaurant_settings not assigned"',
    fix: (
      <>
        No <Mono>time_slots</Mono> table + KV <Mono>restaurant_settings</Mono> → defaults
        11:00–22:00 / 90 min; <strong>
          <Mono>t.table_id</Mono>
        </strong>{' '}
        (live <Mono>check_table_availability</Mono> returns <Mono>table_id</Mono>, not{' '}
        <Mono>id</Mono> — old repo body had this latent bug too)
      </>
    ),
  },
  {
    fn: <Mono>get_available_roles</Mono>,
    error: '42703 column "role" doesn\'t exist',
    fix: (
      <>
        <Mono>SELECT id, name AS role FROM roles</Mono> (TEXT ids)
      </>
    ),
  },
  {
    fn: <Mono>get_restaurant_customization_data</Mono>,
    error: '42703 a.primary_color missing',
    fix: (
      <>
        Live table has <Mono>theme</Mono> (jsonb) — return that
      </>
    ),
  },
  {
    fn: <Mono>get_regional_features</Mono>,
    error: '42P01 regional_features missing',
    fix: (
      <>
        Rewrite to live <Mono>regional_plan_features</Mono>
      </>
    ),
  },
  {
    fn: <Mono>get_regional_pricing</Mono>,
    error: '42P01 regional_pricing missing',
    fix: (
      <>
        Rewrite to live <Mono>regional_plan_pricing</Mono>
      </>
    ),
  },
];

const ERROR_CODES: Array<{ code: React.ReactNode; meaning: string; action: React.ReactNode }> = [
  {
    code: <Mono>PGRST202</Mono>,
    meaning: 'Wrong param names/signature',
    action: (
      <>
        Check the real signature (types.ts or live spec) and retry — NOT necessarily broken
      </>
    ),
  },
  {
    code: (
      <>
        <Mono>42xxx</Mono> <span className="text-xs">(42703, 42804, 42P01)</span>
      </>
    ),
    meaning: 'Column/type/relation error inside the body',
    action: <>Function is genuinely broken — fix the body</>,
  },
  {
    code: (
      <>
        <Mono>55xxx</Mono> <span className="text-xs">(55000)</span>
      </>
    ),
    meaning: 'Runtime exception (e.g., unassigned record)',
    action: <>Fix the body logic</>,
  },
  {
    code: <Mono>42501</Mono>,
    meaning: 'Permission denied (missing EXECUTE or RLS is_admin() policy)',
    action: (
      <>
        Grant EXECUTE or make the function SECURITY DEFINER
      </>
    ),
  },
];

const REFERENCE_FILES: Array<{ file: React.ReactNode; purpose: string }> = [
  {
    file: <Mono>supabase/live-schema.sql</Mono>,
    purpose: '105-table schema reference (generated from live spec)',
  },
  {
    file: <Mono>supabase/fix_handle_new_user_dashboard.sql</Mono>,
    purpose: 'Signup trigger fix (paste-ready)',
  },
  {
    file: <Mono>supabase/fix_user_roles_audit_trigger_dashboard.sql</Mono>,
    purpose: 'user_roles audit trigger fix (paste-ready)',
  },
  {
    file: <Mono>supabase/fix_broken_rpc_functions_dashboard.sql</Mono>,
    purpose: '6 RPC fixes (paste-ready)',
  },
  {
    file: <Mono>supabase/fix_get_restaurant_settings_grant_dashboard.sql</Mono>,
    purpose: 'settings grant (paste-ready)',
  },
  {
    file: (
      <>
        <Mono>supabase/migrations/20260816000000</Mono>
        {'\u2013'}
        <Mono>0004</Mono>
      </>
    ),
    purpose: 'Same fixes as commented migrations',
  },
  {
    file: (
      <>
        <Mono>/tmp/opencode/live-spec.json</Mono> / <Mono>live-schema.json</Mono>
      </>
    ),
    purpose: 'Live schema artifacts',
  },
  {
    file: <Mono>/tmp/opencode/audit-schema-refs.py</Mono>,
    purpose: 'Migration-vs-live audit script',
  },
];

const GOTCHAS: React.ReactNode[] = [
  <>
    <strong>
      <Mono>exec_sql(sql_query)</Mono>
    </strong>{' '}
    exists live but is gated: "Access denied: admin role required" (both anon and service role) —
    do not rely on it.
  </>,
  <>
    <strong>Service role</strong> bypasses RLS for REST queries; <Mono>auth.users</Mono> only via{' '}
    <Mono>/auth/v1/admin/users</Mono>.
  </>,
  <>
    <strong>
      <Mono>profiles</Mono> has NO INSERT policy
    </strong>{' '}
    — the trigger is the only profile creator.
  </>,
  <>
    <strong>anon SELECT on <Mono>profiles</Mono></strong> fails with "permission denied for function
    is_admin" — use service role for diagnostics.
  </>,
  <>
    <strong>Build regenerates</strong> <Mono>supabase/functions/mcp/index.ts</Mono> (gitignored) —
    never commit it.
  </>,
  <>
    <strong>
      <Mono>npm run build</Mono>
    </strong>{' '}
    may mutate <Mono>package.json</Mono>/<Mono>bun.lock</Mono> via the browserslist hook — revert
    both if changed.
  </>,
];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function DatabaseOpsRunbook() {
  const [activeSection, setActiveSection] = useState('architecture');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 scroll-smooth">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Database Ops Runbook
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
              Superadmin
            </span>
          </div>
          <p className="text-slate-500 max-w-3xl">
            Operational guide for diagnosing and fixing critical database issues on the live
            Reservatoo project — the issues found and fixed in the 2026-08-16 audit, plus the exact
            commands and SQL patterns used.
          </p>
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Info className="h-3 w-3" />
            Audit 2026-08-16 · Live project reewcfpjlnufktvahtii.supabase.co
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6 items-start">
        {/* Sticky table of contents */}
        <nav
          className="lg:sticky lg:top-20 rounded-xl border bg-white p-4 space-y-1"
          aria-label="Table of contents"
        >
          <div className="flex items-center gap-2 px-2 pb-2 text-xs font-bold uppercase tracking-widest text-slate-400">
            <List className="h-3.5 w-3.5" />
            On this page
          </div>
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={cn(
                'block rounded-md px-2 py-1.5 text-sm transition-colors',
                activeSection === s.id
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              {s.label}
            </a>
          ))}
        </nav>

        {/* Content */}
        <div className="space-y-8 min-w-0">
          {/* 1. Architecture Facts */}
          <SectionCard
            id="architecture"
            icon={Database}
            title="1. Architecture Facts"
            description="Read this first — every command below assumes these facts."
          >
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-44">Fact</TableHead>
                    <TableHead>Detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ARCHITECTURE_FACTS.map((row) => (
                    <TableRow key={row.fact}>
                      <TableCell className="align-top font-semibold text-slate-900">
                        {row.fact}
                      </TableCell>
                      <TableCell className="align-top text-sm text-slate-600 leading-relaxed">
                        {row.detail}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 mb-3">
                Known schema divergences (repo vs live)
              </h3>
              <ul className="space-y-2.5">
                {DIVERGENCES.map((item, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-slate-600 leading-relaxed">
                    <span className="text-slate-300 mt-0.5 shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </SectionCard>

          {/* 2. Critical Issues Catalog */}
          <SectionCard
            id="issues"
            icon={AlertTriangle}
            title="2. Critical Issues Catalog"
            description="All four issues below were found and fixed in the 2026-08-16 audit — symptom, root cause, fix, and verification."
          >
            {/* 2.1 */}
            <SubBlock title="2.1 Signup completely broken" icon={Bug} badge={FIXED_BADGE}>
              <StatusAlert icon={AlertTriangle} title="Symptom" tone="symptom">
                "unable to add new to database"; no new user ever created (live DB had 9 users, all
                Mar–May 2025).
              </StatusAlert>

              <StatusAlert icon={Bug} title="Root cause (2 bugs, both in the LIVE DB)" tone="cause">
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>
                    <Mono>handle_new_user</Mono> trigger hardcoded <Mono>role_id = 7</Mono> — live{' '}
                    <Mono>roles</Mono> uses TEXT ids → FK violation (
                    <Mono>user_roles_role_id_fkey</Mono>) aborted the whole trigger →{' '}
                    <Mono>auth.users</Mono> insert rolled back.
                  </li>
                  <li>
                    A broken audit trigger on <Mono>user_roles</Mono> wrote TEXT into{' '}
                    <Mono>audit_logs.record_id</Mono> (uuid) → "column record_id is of type uuid but
                    expression is of type text" — surfaced only after bug 1 was fixed.
                  </li>
                </ol>
              </StatusAlert>

              <StatusAlert icon={CheckCircle2} title="Fix (applied live + repo)" tone="fix">
                <ul className="space-y-1.5">
                  <li>
                    <Mono>supabase/migrations/20260816000001_fix_handle_new_user_role_id.sql</Mono>{' '}
                    — schema-agnostic role-id resolution (checks for a <Mono>role</Mono> column →
                    BIGINT schema, else <Mono>name</Mono> column → TEXT schema; case-insensitive{' '}
                    <Mono>lower()</Mono>), per-insert <Mono>BEGIN/EXCEPTION</Mono> isolation so one
                    table failure can never abort profile creation again.
                  </li>
                  <li>
                    <Mono>supabase/migrations/20260816000002_fix_user_roles_audit_trigger.sql</Mono>{' '}
                    — DO block drops ALL non-internal triggers on <Mono>user_roles</Mono>, recreates
                    the correct <Mono>audit_role_changes()</Mono> → <Mono>role_change_audit</Mono>,
                    reattaches <Mono>role_audit_trigger</Mono>.
                  </li>
                  <li>
                    Client: <Mono>src/hooks/auth/useAuthActions.tsx</Mono> maps DB errors (
                    <Mono>/violates|constraint|permission denied|duplicate key/i</Mono>) → "Signup
                    failed. Please try again."
                  </li>
                </ul>
              </StatusAlert>

              <StatusAlert icon={ClipboardCheck} title="Verify" tone="verify">
                Test signup creates 4 rows — <Mono>profiles</Mono>, <Mono>user_roles</Mono> (
                role='customer', role_id='customer'), <Mono>loyalty_points</Mono> (0/Bronze),{' '}
                <Mono>notification_preferences</Mono>. Clean up test users via{' '}
                <Mono>DELETE /auth/v1/admin/users/{"{id}"}</Mono>.
              </StatusAlert>
            </SubBlock>

            {/* 2.2 */}
            <SubBlock title="2.2 Six broken RPC functions" icon={Terminal} badge={FIXED_BADGE}>
              <p className="text-sm text-slate-600 leading-relaxed">
                All probed live, fixed, and re-verified HTTP 200. Fix file:{' '}
                <Mono>supabase/fix_broken_rpc_functions_dashboard.sql</Mono> (paste-ready) /{' '}
                <Mono>supabase/migrations/20260816000003_fix_broken_rpc_functions.sql</Mono>{' '}
                (commented).
              </p>
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="w-64">Function</TableHead>
                      <TableHead className="w-52">Live error</TableHead>
                      <TableHead>Fix</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {RPC_FIXES.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="align-top">{row.fn}</TableCell>
                        <TableCell className="align-top">
                          <span className="font-mono text-xs text-slate-700">{row.error}</span>
                        </TableCell>
                        <TableCell className="align-top text-sm text-slate-600 leading-relaxed">
                          {row.fix}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </SubBlock>

            {/* 2.3 */}
            <SubBlock
              title="2.3 get_restaurant_settings permission denied"
              icon={AlertCircle}
              badge={FIXED_BADGE}
            >
              <StatusAlert icon={AlertTriangle} title="Symptom" tone="symptom">
                42501 "permission denied for function get_restaurant_settings" (anon).
              </StatusAlert>
              <StatusAlert icon={Bug} title="Root cause" tone="cause">
                Function exists live with param <Mono>rid</Mono> (text) but anon lacked EXECUTE.
              </StatusAlert>
              <StatusAlert icon={CheckCircle2} title="Fix" tone="fix">
                Signature-agnostic grant DO block —{' '}
                <Mono>supabase/migrations/20260816000004_grant_get_restaurant_settings.sql</Mono>.
              </StatusAlert>
              <StatusAlert icon={ClipboardCheck} title="Verify" tone="verify">
                Probe with <Mono>{'{"rid": "<restaurant_id>"}'}</Mono> → HTTP 200 with full settings
                JSON.
              </StatusAlert>
              <StatusAlert icon={Info} title="Note" tone="note">
                The app never calls this function (types.ts only) — latent consistency fix.
              </StatusAlert>
            </SubBlock>

            {/* 2.4 */}
            <SubBlock title="2.4 Migration conflicts" icon={FileText} badge={FIXED_BADGE}>
              <p className="text-sm text-slate-600 leading-relaxed">
                5 migrations would <strong>re-break the app</strong> if applied to live (old broken
                function bodies, hardcoded <Mono>role_id = 7</Mono>, pre-TEXT-roles schema, 5 tables
                that don't exist live). Deleted in commit <Mono>8833ea3</Mono>:
              </p>
              <ul className="space-y-1.5">
                {[
                  <Mono key="a">20260101000000_initial_schema.sql</Mono>,
                  <>
                    <Mono>20260311022731_...</Mono>, <Mono>20260313215412_...</Mono>,{' '}
                    <Mono>20260401183541_...</Mono> (old <Mono>handle_new_user</Mono> versions)
                  </>,
                  <Mono key="b">20260507000000_fix_handle_new_user.sql</Mono>,
                ].map((item, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-slate-600 leading-relaxed">
                    <span className="text-slate-300 mt-0.5 shrink-0">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-slate-600 leading-relaxed">
                Remaining 44 migrations are conflict-free (idempotent or already applied).
              </p>
            </SubBlock>
          </SectionCard>

          {/* 3. Diagnostic Toolkit */}
          <SectionCard
            id="diagnostics"
            icon={Terminal}
            title="3. Diagnostic Toolkit"
            description="Copy-paste ready commands used during the audit — all paths and env vars reference the live project."
          >
            <SubBlock title="3.1 Dump the live schema (OpenAPI spec)" icon={Terminal}>
              <CodeBlock code={DUMP_SCHEMA} label="dump live schema" />
              <Alert className="bg-slate-50 border-slate-200 [&>svg]:text-slate-500">
                <Info className="h-4 w-4" />
                <AlertTitle className="text-sm font-bold text-slate-900">Note</AlertTitle>
                <AlertDescription className="text-sm text-slate-600 leading-relaxed">
                  <Mono>Accept: application/vnd.pgrst.object+json</Mono> FAILS with PGRST107 — use{' '}
                  <Mono>application/openapi+json</Mono>.
                </AlertDescription>
              </Alert>
            </SubBlock>

            <SubBlock title="3.2 Probe an RPC function live" icon={Terminal}>
              <CodeBlock code={PROBE_RPC} label="probe RPC function" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Error code interpretation
              </h4>
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="w-56">Code</TableHead>
                      <TableHead className="w-64">Meaning</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ERROR_CODES.map((row, i) => (
                      <TableRow key={i}>
                        <TableCell className="align-top">{row.code}</TableCell>
                        <TableCell className="align-top text-sm text-slate-600">
                          {row.meaning}
                        </TableCell>
                        <TableCell className="align-top text-sm text-slate-600 leading-relaxed">
                          {row.action}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </SubBlock>

            <SubBlock title="3.3 Real IDs for probes" icon={Terminal}>
              <CodeBlock code={REAL_IDS} label="real IDs" />
            </SubBlock>

            <SubBlock title="3.4 Audit migrations vs live schema" icon={Terminal}>
              <CodeBlock code={AUDIT_MIGRATIONS} label="audit migrations" />
            </SubBlock>

            <SubBlock title="3.5 Build & test" icon={Terminal}>
              <CodeBlock code={BUILD_TEST} label="build and test" />
            </SubBlock>

            <SubBlock title="3.6 Git push pattern" icon={Terminal}>
              <CodeBlock code={GIT_PUSH} label="git push pattern" />
            </SubBlock>
          </SectionCard>

          {/* 4. SQL Fix Patterns */}
          <SectionCard
            id="sql-patterns"
            icon={Wrench}
            title="4. SQL Fix Patterns"
            description="Paste-ready patterns for the dashboard SQL editor."
          >
            <Alert variant="destructive" className="[&>svg]:text-destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle className="text-sm font-bold text-slate-900">
                Dashboard editor rules
              </AlertTitle>
              <AlertDescription className="text-sm text-slate-600 leading-relaxed">
                Paste the ENTIRE statement/block — a fragment gives "syntax error at or near WHERE".{' '}
                <Mono>--</Mono> comments can get mangled on paste → keep dashboard copies
                comment-free (files named <Mono>*_dashboard.sql</Mono>).
              </AlertDescription>
            </Alert>

            <SubBlock title="4.1 Replace a function whose return type changed (42P13)" icon={Wrench}>
              <p className="text-sm text-slate-600 leading-relaxed">
                <Mono>CREATE OR REPLACE</Mono> cannot change a return type. Drop every overload by
                name first:
              </p>
              <CodeBlock code={DROP_OVERLOADS} label="drop function overloads" />
            </SubBlock>

            <SubBlock title="4.2 Re-grant EXECUTE after DROP (DROP removes grants)" icon={Wrench}>
              <CodeBlock code={GRANT_EXECUTE} label="grant execute" />
              <p className="text-sm text-slate-600 leading-relaxed">
                Signature-agnostic variant (grants every overload by name):
              </p>
              <CodeBlock code={GRANT_ALL_OVERLOADS} label="grant execute all overloads" />
            </SubBlock>

            <SubBlock
              title="4.3 SECURITY DEFINER (42501 from RLS is_admin() policies)"
              icon={Wrench}
            >
              <p className="text-sm text-slate-600 leading-relaxed">
                Plain SQL functions run with invoker rights → RLS policies calling{' '}
                <Mono>is_admin()</Mono> block anon. Tables with such policies:{' '}
                <Mono>roles</Mono>, <Mono>regional_plan_features</Mono>,{' '}
                <Mono>regional_plan_pricing</Mono> (not <Mono>restaurant_appearance_settings</Mono>
                ). Fix: add <Mono>SECURITY DEFINER</Mono> to the function.
              </p>
            </SubBlock>

            <SubBlock title="4.4 Dump live function definitions (before fixing)" icon={Wrench}>
              <CodeBlock code={DUMP_FUNCS} label="dump function definitions" />
            </SubBlock>
          </SectionCard>

          {/* 5. Reference Files */}
          <SectionCard
            id="reference-files"
            icon={FileText}
            title="5. Reference Files"
            description="Authoritative artifacts — paste-ready copies live in supabase/, commented versions in supabase/migrations/."
          >
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-1/2">File</TableHead>
                    <TableHead>Purpose</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {REFERENCE_FILES.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell className="align-top">{row.file}</TableCell>
                      <TableCell className="align-top text-sm text-slate-600 leading-relaxed">
                        {row.purpose}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </SectionCard>

          {/* 6. Key Gotchas */}
          <SectionCard
            id="gotchas"
            icon={AlertCircle}
            title="6. Key Gotchas"
            description="Hard-won lessons from the audit — read before touching the live DB."
          >
            <ol className="space-y-3">
              {GOTCHAS.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-600 leading-relaxed">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                    {i + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export default DatabaseOpsRunbook;