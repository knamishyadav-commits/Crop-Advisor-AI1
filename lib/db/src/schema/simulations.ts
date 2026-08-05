import { createInsertSchema } from "drizzle-zod";
import { jsonb, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const simulationLogsTable = pgTable("simulation_logs", {
  id: text("id").primaryKey(),
  farmId: text("farm_id").notNull(),
  userId: text("user_id").notNull().default("demo-user"),
  farmName: text("farm_name").notNull(),
  cropName: text("crop_name").notNull(),
  temperatureDelta: numeric("temperature_delta", { precision: 5, scale: 2 }).notNull(),
  rainfallDeltaPct: numeric("rainfall_delta_pct", { precision: 6, scale: 2 }).notNull(),
  baselineYieldKgPerAcre: numeric("baseline_yield_kg_per_acre", { precision: 10, scale: 2 }).notNull(),
  simulatedYieldKgPerAcre: numeric("simulated_yield_kg_per_acre", { precision: 10, scale: 2 }).notNull(),
  yieldChangePercentage: numeric("yield_change_percentage", { precision: 6, scale: 2 }).notNull(),
  projectedFinancialLossOrGainUsd: numeric("projected_financial_loss_or_gain_usd", { precision: 12, scale: 2 }).notNull(),
  adaptationStrategy: text("adaptation_strategy").notNull(),
  chart: jsonb("chart").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSimulationSchema = createInsertSchema(simulationLogsTable).omit({ createdAt: true });
export type InsertSimulation = z.infer<typeof insertSimulationSchema>;
export type Simulation = typeof simulationLogsTable.$inferSelect;