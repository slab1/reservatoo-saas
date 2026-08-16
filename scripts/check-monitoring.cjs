/**
 * CI smoke test: verify that all monitoring utility modules can be loaded
 * in a Node.js environment.
 *
 * The modules import TypeScript and reference Vite-only compile-time globals
 * (`import.meta.env.*`) at class-field initialisation time, so they cannot be
 * loaded directly with `node -e require(...)` on Node 20. We bundle them with
 * esbuild (a devDependency) for the Node platform, defining the env globals,
 * then require the bundle and exit.
 */
const esbuild = require('esbuild');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');

const MODULES = [
  'src/utils/system-diagnostics.ts',
  'src/utils/system-health.ts',
  'src/utils/production-monitoring.ts',
  'src/utils/advanced-cache-manager.ts',
];

// Placeholder values so modules that read env vars at import time do not crash.
const ENV_DEFINES = {
  DEV: 'true',
  PROD: 'false',
  VITE_APP_NAME: 'Reservatoo',
  VITE_APP_URL: 'http://localhost',
  VITE_DEFAULT_RESERVATION_DEPOSIT: '0',
  VITE_ENABLE_DEV_MONITORING: 'false',
  VITE_GA_TRACKING_ID: '',
  VITE_MAX_PARTY_SIZE: '12',
  VITE_STRIPE_PUBLISHABLE_KEY: 'dummy',
  VITE_SUPABASE_ANON_KEY: 'dummy-anon-key',
  VITE_SUPABASE_PROJECT_ID: 'reewcfpjlnufktvahtii',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'dummy-publishable-key',
  VITE_SUPABASE_URL: 'https://reewcfpjlnufktvahtii.supabase.co',
  VITE_VAPID_PUBLIC_KEY: 'dummy',
};

const defines = {
  'import.meta.env.DEV': JSON.stringify(ENV_DEFINES.DEV),
  'import.meta.env.PROD': JSON.stringify(ENV_DEFINES.PROD),
};
for (const [key, value] of Object.entries(ENV_DEFINES)) {
  defines[`import.meta.env.${key}`] = JSON.stringify(value);
}

// Entry file that imports every module under test.
const entry = path.join(require('os').tmpdir(), 'monitoring-entry.ts');
// Write the bundle INSIDE the repo (node_modules/.cache) so Node's require
// resolution for external packages (sonner, @supabase/supabase-js) walks up
// into the repo's node_modules. A bundle in os.tmpdir() cannot resolve them
// on CI, where the repo lives at /home/runner/work/... (not /tmp/opencode/...).
const outfile = path.join(REPO_ROOT, 'node_modules', '.cache', 'monitoring-bundle.cjs');
const { writeFileSync, mkdirSync } = require('fs');
mkdirSync(path.dirname(outfile), { recursive: true });
writeFileSync(
  entry,
  MODULES.map((m) => `import "${path.join(REPO_ROOT, m)}";`).join('\n') + '\n'
);

const aliasPlugin = {
  name: 'alias',
  setup(build) {
    build.onResolve({ filter: /^@\// }, args => {
      let fullPath = path.join(REPO_ROOT, 'src', args.path.slice(2));
      if (!path.extname(fullPath)) {
        try {
          if (require('fs').existsSync(fullPath + '.ts')) fullPath += '.ts';
          else if (require('fs').existsSync(fullPath + '/index.ts')) fullPath += '/index.ts';
        } catch {}
      }
      return { path: fullPath };
    });
  },
};

async function main() {
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    define: defines,
    outfile,
    absWorkingDir: REPO_ROOT,
    plugins: [aliasPlugin],
    external: ['sonner', '@supabase/supabase-js'],
    logLevel: 'silent',
  });

  require(outfile);
  console.log('All monitoring modules loaded successfully');
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed to load monitoring modules:', err.message);
  process.exit(1);
});
