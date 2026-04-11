import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const runbooksTable = pgTable("runbooks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"),
  content: text("content").notNull(),
  serviceId: integer("service_id"),
  isAiGenerated: boolean("is_ai_generated").notNull().default(false),
  tags: text("tags").array().notNull().default([]),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertRunbookSchema = createInsertSchema(runbooksTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertRunbook = z.infer<typeof insertRunbookSchema>;
export type Runbook = typeof runbooksTable.$inferSelect;
