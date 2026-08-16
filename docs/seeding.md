# Database Seeding System Documentation

This document describes the database seeding system designed for administrators of the Reservatoo SaaS platform.

## Overview

The seeding system provides a robust way to initialize or update the database with demo data, system defaults, and test configurations across multiple environments.

## Core Components

- **`src/utils/database-seeder.ts`**: The main `DatabaseSeeder` class handling logic for upserting data, clearing tables, and logging.
- **`src/utils/seed-data.ts`**: Centralized repository of seed data for `development`, `testing`, and `production`.
- **`src/pages/SeedDemoData.tsx`**: Administrator UI for triggering and monitoring seed operations.
- **`scripts/seed-cli.ts`**: Command-line interface for automated seeding.

## Admin Features

### 1. Environment-Specific Seeding
Choose between different data subsets:
- **Development**: Full dataset with varied demo records.
- **Testing**: Specialized data for edge cases and unit tests.
- **Production**: Minimal configuration required for system startup.

### 2. Selective Seeding
Administrators can choose specific tables or modules to seed. This is useful for updating only parts of the system without affecting others.

### 3. Dry-Run Mode
Preview operations without modifying the database. Highly recommended before performing updates in sensitive environments.

### 4. Automated Execution (CLI)
Support for automated seeding via npm scripts:
```bash
# Basic development seed
npm run seed

# Seed specific environment
npm run seed -- testing

# Clear data before seeding
npm run seed -- development --clear

# Dry run preview
npm run seed -- development --dry-run
```

### 5. Audit Trails & Logging
All operations are logged in the `audit_logs` table (except dry runs) and visible in real-time in the Admin UI logs panel.

### 6. Data Integrity Validation
Automated checks for:
- Existence of required tables per environment.
- Foreign key consistency across restaurants, locations, tables, and menus.

## Seed Data Format (`seed-data.ts`)

The `ENV_SEED_DATA` object follows this structure:

```typescript
export const ENV_SEED_DATA = {
  development: { ... },
  testing: { ... },
  production: { ... }
};
```

## Security
Seeding operations require authentication and are restricted to users with the `admin` role. All operations follow Supabase Row-Level Security (RLS) policies.
