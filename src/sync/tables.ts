/**
 * What the sync engine knows about each table: its remote columns (snake_case, identical on
 * the phone and in Postgres), its primary key, which columns are booleans (0/1 on the phone),
 * and a Zod schema that every downloaded row must pass.
 *
 * Order matters: parents before children, because the server enforces foreign keys
 * (SYNC_AND_SECURITY.md section 4).
 */
import { z } from 'zod';

const uuid = z.string().min(1);
const timestamp = z.string().min(1);
const nullableTimestamp = timestamp.nullable();
const int = z.number().int();

const common = {
  created_at: timestamp,
  updated_at: timestamp,
  server_updated_at: timestamp,
};

export type SyncTableName =
  'categories' | 'quick_items' | 'budgets' | 'user_settings' | 'expenses' | 'time_entries';

export type SyncTableSpec = {
  name: SyncTableName;
  pk: 'id' | 'user_id';
  /** Columns uploaded and downloaded (server_updated_at is server-owned and download-only). */
  columns: readonly string[];
  booleans: readonly string[];
  remoteRow: z.ZodType<Record<string, unknown>>;
};

export const SYNC_TABLES: readonly SyncTableSpec[] = [
  {
    name: 'categories',
    pk: 'id',
    columns: [
      'id',
      'user_id',
      'kind',
      'name',
      'icon',
      'color',
      'sort_order',
      'is_archived',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleans: ['is_archived'],
    remoteRow: z.object({
      id: uuid,
      user_id: uuid,
      kind: z.enum(['money', 'time']),
      name: z.string(),
      icon: z.string(),
      color: z.string(),
      sort_order: int,
      is_archived: z.boolean(),
      deleted_at: nullableTimestamp,
      ...common,
    }),
  },
  {
    name: 'quick_items',
    pk: 'id',
    columns: [
      'id',
      'user_id',
      'category_id',
      'name',
      'default_amount_paise',
      'default_duration_minutes',
      'sort_order',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleans: [],
    remoteRow: z.object({
      id: uuid,
      user_id: uuid,
      category_id: uuid,
      name: z.string(),
      default_amount_paise: int.nullable(),
      default_duration_minutes: int.nullable(),
      sort_order: int,
      deleted_at: nullableTimestamp,
      ...common,
    }),
  },
  {
    name: 'budgets',
    pk: 'id',
    columns: [
      'id',
      'user_id',
      'category_id',
      'amount_paise',
      'period',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleans: [],
    remoteRow: z.object({
      id: uuid,
      user_id: uuid,
      category_id: uuid.nullable(),
      amount_paise: int.positive(),
      period: z.literal('monthly'),
      deleted_at: nullableTimestamp,
      ...common,
    }),
  },
  {
    name: 'user_settings',
    pk: 'user_id',
    columns: [
      'user_id',
      'display_name',
      'monthly_income_paise',
      'onboarding_completed',
      'created_at',
      'updated_at',
    ],
    booleans: ['onboarding_completed'],
    remoteRow: z.object({
      user_id: uuid,
      display_name: z.string().nullable(),
      monthly_income_paise: int.nonnegative().nullable(),
      onboarding_completed: z.boolean(),
      ...common,
    }),
  },
  {
    name: 'expenses',
    pk: 'id',
    columns: [
      'id',
      'user_id',
      'category_id',
      'amount_paise',
      'note',
      'entry_date',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleans: [],
    remoteRow: z.object({
      id: uuid,
      user_id: uuid,
      category_id: uuid,
      amount_paise: int.positive(),
      note: z.string().nullable(),
      entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      deleted_at: nullableTimestamp,
      ...common,
    }),
  },
  {
    name: 'time_entries',
    pk: 'id',
    columns: [
      'id',
      'user_id',
      'category_id',
      'activity',
      'duration_minutes',
      'entry_date',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleans: [],
    remoteRow: z.object({
      id: uuid,
      user_id: uuid,
      category_id: uuid,
      activity: z.string().nullable(),
      duration_minutes: int.min(1).max(1440),
      entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      deleted_at: nullableTimestamp,
      ...common,
    }),
  },
];

export type SqlRow = Record<string, unknown>;

/** Phone row → upload payload: 0/1 become booleans. */
export function toRemote(spec: SyncTableSpec, row: SqlRow): SqlRow {
  const out: SqlRow = {};
  for (const column of spec.columns) {
    const value = row[column];
    out[column] = spec.booleans.includes(column) ? value === 1 || value === true : value;
  }
  return out;
}

const TIMESTAMP_COLUMNS = ['created_at', 'updated_at', 'deleted_at'];

/**
 * Downloaded row → phone row. Booleans become 0/1 and edit timestamps are normalized to the
 * phone's ISO "Z" format. server_updated_at is kept exactly as the server sent it: it is the
 * download cursor and needs its full microsecond precision.
 */
export function toLocal(spec: SyncTableSpec, row: SqlRow): SqlRow {
  const out: SqlRow = {};
  for (const column of spec.columns) {
    const value = row[column];
    if (spec.booleans.includes(column)) out[column] = value ? 1 : 0;
    else if (TIMESTAMP_COLUMNS.includes(column) && typeof value === 'string')
      out[column] = new Date(value).toISOString();
    else out[column] = value ?? null;
  }
  out.server_updated_at = row.server_updated_at;
  return out;
}
