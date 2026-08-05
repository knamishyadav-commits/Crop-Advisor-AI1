import { createInsertSchema } from "drizzle-zod";
import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const advisoriesTable = pgTable("advisories", {
  id: text("id").primaryKey(),
  farmId: text("farm_id").notNull(),
  userId: text("user_id").notNull().default("demo-user"),
  farmName: text("farm_name").notNull(),
  targetSeason: text("target_season").notNull(),
  farmerGoal: text("farmer_goal").notNull(),
  recommendedCrops: jsonb("recommended_crops").notNull(),
  fertilizerSchedule: jsonb("fertilizer_schedule").notNull(),
  riskMitigation: jsonb("risk_mitigation").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAdvisorySchema = createInsertSchema(advisoriesTable).omit({ createdAt: true });
export type InsertAdvisory = z.infer<typeof insertAdvisorySchema>;
export type Advisory = typeof advisoriesTable.$inferSelect;