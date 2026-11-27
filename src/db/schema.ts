/**
 * Phone database schema (DATA_MODEL.md section 4). Mirrors the Supabase tables, plus two
 * phone-only columns: `dirty` (changed here, not yet uploaded) and `sync_error`.
 *
 * Conventions: ids are UUID text created on the device, timestamps are ISO-8601 text,
 * `entry_date` is 'YYYY-MM-DD', money is integer paise, time is integer minutes.
 * Foreign keys are deliberately NOT declared: sync may apply rows in any order.
 */
import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Columns every synced table has. */
const syncColumns = {
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  serverUpdatedAt: text('server_updated_at'),
  dirty: integer('dirty', { mode: 'boolean' }).notNull().default(true),
  syncError: text('sync_error'),
};

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey().notNull(),
    userId: text('user_id').notNull(),
    kind: text('kind', { enum: ['money', 'time'] }).notNull(),
    name: text('name').notNull(),
    icon: text('icon').notNull().default('tag'),
    color: text('color').notNull().default('#059669'),
    sortOrder: integer('sort_order').notNull().default(0),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    deletedAt: text('deleted_at'),
    ...syncColumns,
  },
  (t) => [check('categories_kind_check', sql`${t.kind} IN ('money','time')`)],
);

export const quickItems = sqliteTable('quick_items', {
  id: text('id').primaryKey().notNull(),
  userId: text('user_id').notNull(),
  categoryId: text('category_id').notNull(),
  name: text('name').notNull(),
  defaultAmountPaise: integer('default_amount_paise'),
  defaultDurationMinutes: integer('default_duration_minutes'),
  sortOrder: integer('sort_order').notNull().default(0),
  deletedAt: text('deleted_at'),
  ...syncColumns,
});

export const expenses = sqliteTable(
  'expenses',
  {
    id: text('id').primaryKey().notNull(),
    userId: text('user_id').notNull(),
    categoryId: text('category_id').notNull(),
    amountPaise: integer('amount_paise').notNull(),
    note: text('note'),
    entryDate: text('entry_date').notNull(),
    deletedAt: text('deleted_at'),
    ...syncColumns,
  },
  (t) => [
    check('expenses_amount_check', sql`${t.amountPaise} > 0`),
    index('idx_expenses_date')
      .on(t.entryDate)
      .where(sql`${t.deletedAt} IS NULL`),
    index('idx_expenses_cat')
      .on(t.categoryId)
      .where(sql`${t.deletedAt} IS NULL`),
  ],
);

export const timeEntries = sqliteTable(
  'time_entries',
  {
    id: text('id').primaryKey().notNull(),
    userId: text('user_id').notNull(),
    categoryId: text('category_id').notNull(),
    activity: text('activity'),
    durationMinutes: integer('duration_minutes').notNull(),
    entryDate: text('entry_date').notNull(),
    deletedAt: text('deleted_at'),
    ...syncColumns,
  },
  (t) => [
    check('time_duration_check', sql`${t.durationMinutes} BETWEEN 1 AND 1440`),
    index('idx_time_date')
      .on(t.entryDate)
      .where(sql`${t.deletedAt} IS NULL`),
    index('idx_time_cat')
      .on(t.categoryId)
      .where(sql`${t.deletedAt} IS NULL`),
  ],
);

export const budgets = sqliteTable(
  'budgets',
  {
    /** Deterministic UUIDv5, see budgetId() in src/lib/uuid.ts. */
    id: text('id').primaryKey().notNull(),
    userId: text('user_id').notNull(),
    /** null = overall monthly budget. */
    categoryId: text('category_id'),
    amountPaise: integer('amount_paise').notNull(),
    period: text('period', { enum: ['monthly'] })
      .notNull()
      .default('monthly'),
    deletedAt: text('deleted_at'),
    ...syncColumns,
  },
  (t) => [check('budgets_amount_check', sql`${t.amountPaise} > 0`)],
);

export const userSettings = sqliteTable(
  'user_settings',
  {
    userId: text('user_id').primaryKey().notNull(),
    displayName: text('display_name'),
    monthlyIncomePaise: integer('monthly_income_paise'),
    onboardingCompleted: integer('onboarding_completed', { mode: 'boolean' })
      .notNull()
      .default(false),
    ...syncColumns,
  },
  (t) => [
    check('income_check', sql`${t.monthlyIncomePaise} IS NULL OR ${t.monthlyIncomePaise} >= 0`),
  ],
);

/** Sync bookkeeping, never uploaded. Keys like 'cursor:expenses', 'owner_user_id'. */
export const syncState = sqliteTable('sync_state', {
  key: text('key').primaryKey().notNull(),
  value: text('value').notNull(),
});

export type Category = typeof categories.$inferSelect;
export type QuickItem = typeof quickItems.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type UserSettings = typeof userSettings.$inferSelect;
