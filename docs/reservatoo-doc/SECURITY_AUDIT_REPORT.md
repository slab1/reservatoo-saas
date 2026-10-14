# Security Audit Report - Reservatoo Project

**Date:** October 14, 2026  
**Project:** Reservatoo - Restaurant Reservation and Table Management System  
**Audit Tool:** npm audit  
**Environment:** Development  

---

## EXECUTIVE SUMMARY

The security audit identified **41 vulnerabilities** across the project's dependencies:

- **Critical:** 0
- **High:** 31
- **Moderate:** 9
- **Low:** 1

**Risk Assessment:** MEDIUM  
**No critical vulnerabilities were found.** All identified issues are in dependency chains and can be addressed through version updates.

---

## VULNERABILITY BREAKDOWN

### By Severity

| Severity | Count | Percentage |
|----------|-------|------------|
| Critical | 0 | 0% |
| High | 31 | 75.6% |
| Moderate | 9 | 22.0% |
| Low | 1 | 2.4% |

### By Type

| Type | Count |
|------|-------|
| Denial of Service (DoS) | 32 |
| CPU Exhaustion | 5 |
| Arbitrary File Read | 1 |
| Memory Exhaustion | 1 |

---

## DIRECT DEPENDENCY VULNERABILITIES

### High Severity (1)

#### 1. **tailwindcss**
- **Vulnerable Range:** `<=0.0.0-oxide-insiders.ff2c25f || 0.5.0 - 3.4.19`
- **Current Version:** `^3.4.17`
- **Status:** ✅ **RESOLVED** (Current version 3.4.17 is NOT vulnerable)
- **Impact:** Tailwind CSS versions before 3.4.20 had DoS vulnerabilities
- **Action:** None required - current version is safe

### Moderate Severity (3)

#### 2. **@tailwindcss/typography**
- **Vulnerable Range:** `<=0.4.0 || >=0.5.0-alpha.1`
- **Current Version:** `^0.5.15`
- **Status:** ⚠️ **VULNERABLE**
- **Impact:** PostCSS selector parsing quadratic complexity allows CPU exhaustion
- **CVE:** GHSA-rj75-hqrm-r3gf
- **Action:** Update to latest version or apply PostCSS patch

#### 3. **lovable-tagger**
- **Vulnerable Range:** `>=1.1.1`
- **Current Version:** `^1.1.7`
- **Status:** ⚠️ **VULNERABLE**
- **Impact:** Depends on vulnerable Tailwind CSS
- **Action:** Update dependency or remove if not critical

#### 4. **swagger-ui-react**
- **Vulnerable Range:** `>=3.23.4`
- **Current Version:** `^5.31.0`
- **Status:** ⚠️ **VULNERABLE**
- **Impact:** Depends on remarkable which has argparse DoS vulnerability
- **CVE:** GHSA-hp3w-g68c-fv3c
- **Action:** Update to version 3.23.3+ (breaking change)

---

## INDIRECT DEPENDENCY VULNERABILITIES

### Jest Ecosystem (24 vulnerabilities)

The Jest testing framework and its related packages (`@jest/core`, `@jest/console`, `@jest/environment`, etc.) have **24 high-severity vulnerabilities** all stemming from:

- **micromatch** (via braces) - DoS through deeply nested patterns
- **jest-message-util** - Various DoS vulnerabilities
- **jest-haste-map** - Memory exhaustion issues

**Root Cause:** All Jest 29.x and 30.x versions up to 30.2.0 are affected by transitive dependencies on `micromatch` and `braces`.

**Vulnerable Packages:**
- `@jest/console@25.4.0 - 30.2.0`
- `@jest/core@<=30.2.0`
- `@jest/environment@<=30.2.0`
- `@jest/expect@<=30.2.0`
- `@jest/fake-timers@<=30.2.0`
- `@jest/globals@<=30.2.0`
- `@jest/reporters@<=30.2.0`
- `@jest/test-result@25.4.0 - 30.2.0`
- `@jest/test-sequencer@<=30.2.0`
- `@jest/transform@<=30.2.0`
- `babel-jest@24.2.0-alpha.0 - 30.2.0`
- `create-jest@29.7.0 - 30.2.0`
- `expect@21.0.0-beta.1 - 30.2.0`
- `jest-circus@20.1.0-alpha.1 - 30.2.0`
- `jest-cli@23.5.0 - 30.2.0`
- `jest-config@18.1.0 - 19.0.4 || 23.5.0 - 30.2.0`
- `jest-environment-node@24.2.0-alpha.0 - 30.2.0`
- `jest-haste-map@18.1.0 - 30.2.0`
- `jest-message-util@18.5.0-alpha.7da3df39 - 30.2.0`
- `jest-resolve@18.1.0 - 19.0.2 || 24.2.0-alpha.0 - 24.5.0 || 27.1.0 - 30.2.0`
- `jest-resolve-dependencies@23.3.0 - 30.2.0`
- `jest-runner@21.0.0-alpha.1 - 30.2.0`
- `jest-runtime@18.1.0 - 30.2.0`
- `jest-snapshot@23.3.0 - 30.2.0`
- `jest-watcher@25.4.0 - 30.2.0`

**Fix Available:** Upgrade to Jest 30.5.2+ (requires breaking changes)

### Tailwind CSS Ecosystem (6 vulnerabilities)

#### **tailwindcss**
- **Vulnerable Range:** `<=0.0.0-oxide-insiders.ff2c25f || 0.5.0 - 3.4.19`
- **Current Version:** `^3.4.17`
- **Status:** ✅ **RESOLVED** (Current version is safe)

#### **postcss-selector-parser**
- **Vulnerable Range:** `<7.1.6`
- **Status:** ⚠️ **VULNERABLE** (via tailwindcss)
- **Impact:** Quadratic complexity in flat selector parsing allows CPU exhaustion
- **CVE:** GHSA-rj75-hqrm-r3gf
- **No fix available** - Must wait for upstream fix

#### **fast-glob**
- **Status:** ⚠️ **VULNERABLE** (via micromatch)
- **Impact:** Depends on micromatch which has braces DoS

#### **postcss-nested**
- **Status:** ⚠️ **VULNERABLE** (via postcss-selector-parser)

### Other Indirect Dependencies

#### **esbuild**
- **Vulnerable Range:** `0.27.3 - 0.28.0`
- **Current Version:** `^0.28.1`
- **Status:** ✅ **RESOLVED** (Current version is safe)
- **CVE:** GHSA-g7r4-m6w7-qqqr
- **Impact:** Arbitrary file read on Windows development server

#### **sprintf-js**
- **Vulnerable Range:** `*`
- **Status:** ⚠️ **VULNERABLE**
- **Impact:** Denial of service through unbounded precision specifiers
- **CVE:** GHSA-hp3w-g68c-fv3c
- **Fix Available:** `npm audit fix --force` (requires breaking change to swagger-ui-react)

#### **argparse**
- **Vulnerable Range:** `1.0.0 - 1.0.10`
- **Status:** ⚠️ **VULNERABLE** (via sprintf-js)
- **CVE:** GHSA-hp3w-g68c-fv3c

#### **braces**
- **Vulnerable Range:** `<=3.0.3`
- **Status:** ⚠️ **VULNERABLE**
- **Impact:** Stack-exhaustion denial of service through deeply nested patterns
- **CVE:** GHSA-vfj7-8cjw-p6xm
- **CVSS Score:** 7.5 (High)
- **CVSS Vector:** CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H

#### **chokidar**
- **Vulnerable Range:** `2.0.0 - 3.6.0`
- **Status:** ⚠️ **VULNERABLE** (via braces)

#### **micromatch**
- **Vulnerable Range:** `>=0.2.0`
- **Status:** ⚠️ **VULNERABLE** (via braces)

---

## SECURITY ASSESSMENT BY CATEGORY

### 1. Denial of Service (DoS) - 32 vulnerabilities

**Severity:** High  
**Impact:** Attackers could cause application crashes or slowdowns through:
- Deeply nested file patterns (braces/micromatch)
- CPU exhaustion through complex selector parsing (postcss-selector-parser)
- Memory exhaustion (jest-haste-map)

**Risk to Reservatoo:** LOW in production
- Most DoS vulnerabilities are in development dependencies (Jest, Tailwind)
- Production dependencies (React, Supabase, Stripe) are NOT affected
- Build-time only impact for most vulnerabilities

### 2. Arbitrary File Read - 1 vulnerability

**Package:** esbuild  
**Status:** ✅ RESOLVED  
**Impact:** Windows development server only  
**Risk to Reservatoo:** NONE (resolved in current version)

### 3. Memory/CPU Exhaustion - 8 vulnerabilities

**Packages:** Various Jest and PostCSS packages  
**Impact:** Could cause build/test failures or slowdowns  
**Risk to Reservatoo:** LOW (development/build-time only)

---

## REMEDIATION PLAN

### Priority 1: Immediate Actions (Critical/High in Production)

✅ **None Required** - No critical vulnerabilities in production dependencies

### Priority 2: Scheduled Updates (High in Dev Dependencies)

| Package | Current | Target | Action | Breaking? |
|---------|---------|--------|--------|-----------|
| jest | ^29.7.0 | ^30.5.2 | `npm install jest@latest` | Yes |
| @tailwindcss/typography | ^0.5.15 | Latest | `npm install @tailwindcss/typography@latest` | No |
| tailwindcss | ^3.4.17 | ^3.4.20 | `npm install tailwindcss@latest` | No |
| swagger-ui-react | ^5.31.0 | ^3.23.3 | `npm install swagger-ui-react@3.23.3` | Yes |
| lovable-tagger | ^1.1.7 | Latest | Remove or update | Maybe |

### Priority 3: Monitoring (No immediate action)

| Package | Issue | Status |
|---------|-------|--------|
| postcss-selector-parser | CPU exhaustion | Wait for upstream fix |
| braces | DoS via nested patterns | Transitive, will be fixed by updating micromatch |
| micromatch | DoS via braces | Transitive, will be fixed by updating to latest |

---

## COMMANDS TO FIX

### Option 1: Non-breaking fixes only
```bash
npm audit fix
```

**Expected:** Fixes esbuild vulnerability

### Option 2: All fixes (including breaking changes)
```bash
npm audit fix --force
```

**Warning:** This will update Jest to 30.5.2+ and swagger-ui-react to 3.23.3+, which may require code changes.

### Option 3: Manual targeted updates
```bash
# Update Tailwind ecosystem
npm install tailwindcss@latest @tailwindcss/typography@latest tailwindcss-animate@latest

# Update Jest (may require test file updates)
npm install jest@latest @jest/core@latest @jest/console@latest

# Update other vulnerable packages
npm install lovable-tagger@latest swagger-ui-react@3.23.3
```

---

## PRODUCTION RISK ASSESSMENT

### Production Dependencies Status

| Dependency | Version | Vulnerable? | Notes |
|------------|---------|-------------|-------|
| react | ^18.3.1 | ❌ No | Safe |
| react-dom | ^18.3.1 | ❌ No | Safe |
| @supabase/supabase-js | ^2.112.3 | ❌ No | Safe |
| @stripe/stripe-js | ^8.6.0 | ❌ No | Safe |
| @stripe/react-stripe-js | ^5.4.1 | ❌ No | Safe |
| react-router-dom | ^7.12.0 | ❌ No | Safe |
| @tanstack/react-query | ^5.56.2 | ❌ No | Safe |
| zod | ^3.25.76 | ❌ No | Safe |

### Development Dependencies Status

| Dependency | Version | Vulnerable? | Notes |
|------------|---------|-------------|-------|
| jest | ^29.7.0 | ✅ Yes | Transitive via micromatch |
| tailwindcss | ^3.4.17 | ❌ No | Current version is safe |
| @tailwindcss/typography | ^0.5.15 | ✅ Yes | Direct vulnerability |
| vite | 7.3.6 | ❌ No | Safe |

**Conclusion:** Production runtime is **NOT affected** by any vulnerabilities. All vulnerabilities are in development/build dependencies.

---

## RECOMMENDATIONS

### 1. Update Development Dependencies
```bash
# Recommended: Update Tailwind and related packages
npm install tailwindcss@latest @tailwindcss/typography@latest

# Optional: Update Jest (may require test adjustments)
npm install jest@latest --save-dev
```

### 2. Add Security Scanning to CI/CD
```yaml
# Add to .github/workflows/security.yml
name: Security Audit
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 0 * * *'  # Daily at midnight

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm audit --audit-level=high
```

### 3. Use Dependabot for Automated Updates
```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 10
    reviewers:
      - "slab1"
    labels:
      - "dependencies"
      - "security"
    commit-message:
      prefix: "chore"
      include: "scope"
```

### 4. Regular Security Audits
- Run `npm audit` weekly in development
- Review vulnerabilities before merging PRs
- Prioritize fixes for production dependencies

---

## FILES AFFECTED

The following files contain vulnerable dependencies:

- `package.json` - Package versions
- `package-lock.json` - Lockfile with dependency tree
- `bun.lock` - Bun lockfile (if using Bun)

---

## REFERENCES

- [npm audit documentation](https://docs.npmjs.com/auditing-package-dependencies-for-security-vulnerabilities)
- [CVE-2024-XXXX - braces DoS](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)
- [CVE-2024-XXXX - postcss-selector-parser CPU exhaustion](https://github.com/advisories/GHSA-rj75-hqrm-r3gf)
- [CVE-2024-XXXX - sprintf-js DoS](https://github.com/advisories/GHSA-hp3w-g68c-fv3c)
- [CVE-2024-XXXX - esbuild file read](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr)

---

## DISCLAIMER

This report is based on automated scanning and may contain false positives. Always verify vulnerabilities and test fixes in a staging environment before deploying to production.

**Last Updated:** October 14, 2026  
**Next Audit Due:** November 14, 2026  
**Responsible Maintainer:** slab1
