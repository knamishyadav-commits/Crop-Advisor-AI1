import { createInsertSchema } from "drizzle-zod";
import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const diagnosticsTable = pgTable("diagnostics", {
  id: text("id").primaryKey(),
  farmId: text("farm_id").notNull(),
  userId: text("user_id").notNull().default("demo-user"),
  farmName: text("farm_name").notNull(),
  symptoms: text("symptoms").notNull(),
  conditionName: text("condition_name").notNull(),
  category: text("category").notNull(),
  confidenceScore: text("confidence_score").notNull(),
  severity: text("severity").notNull(),
  symptomsIdentified: jsonb("symptoms_identified").notNull(),
  treatmentPlan: jsonb("treatment_plan").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDiagnosticSchema = createInsertSchema(diagnosticsTable).omit({ createdAt: true });
export type InsertDiagnostic = z.infer<typeof insertDiagnosticSchema>;
export type Diagnostic = typeof diagnosticsTable.$inferSelect;