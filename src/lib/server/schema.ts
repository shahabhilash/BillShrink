import {
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core';

export const reports = pgTable(
  'reports',
  {
    id: text('id').primaryKey(),
    workload: jsonb('workload').notNull(),
    result: jsonb('result').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    createdAtIdx: index('reports_created_at_idx').on(table.createdAt),
  }),
);

export const leads = pgTable(
  'leads',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull(),
    company: text('company'),
    role: text('role'),
    spendBand: text('spend_band'),
    reportId: text('report_id').references(() => reports.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    emailIdx: index('leads_email_idx').on(table.email),
    reportIdIdx: index('leads_report_id_idx').on(table.reportId),
  }),
);

export const alertSignups = pgTable(
  'alert_signups',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull(),
    reportId: text('report_id').references(() => reports.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    emailReportUnique: unique('alert_signups_email_report_unique').on(table.email, table.reportId),
    reportIdIdx: index('alert_signups_report_id_idx').on(table.reportId),
  }),
);

export const rateLimits = pgTable(
  'rate_limits',
  {
    key: text('key').notNull(),
    windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
    count: integer('count').notNull().default(1),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.key, table.windowStart] }),
  }),
);

export const llmSpend = pgTable('llm_spend', {
  day: date('day').primaryKey(),
  costUsd: numeric('cost_usd', { precision: 12, scale: 6 }).notNull().default('0'),
});

export type ReportRow = typeof reports.$inferSelect;
export type LeadRow = typeof leads.$inferSelect;
export type AlertSignupRow = typeof alertSignups.$inferSelect;
export type RateLimitRow = typeof rateLimits.$inferSelect;
export type LlmSpendDbRow = typeof llmSpend.$inferSelect;
