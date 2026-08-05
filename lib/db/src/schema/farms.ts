import { createInsertSchema } from "drizzle-zod";
import { numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const farmsTable = pgTable("farms", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().default("demo-user"),
  name: text("name").notNull(),
  location: text("location").notNull(),
  sizeAcres: numeric("size_acres", { precision: 10, scale: 2 }).notNull(),
  soilType: text("soil_type").notNull(),
  soilPh: numeric("soil_ph", { precision: 4, scale: 2 }).notNull(),
  nitrogenLevel: numeric("nitrogen_level", { precision: 10, scale: 2 }).notNull(),
  phosphorusLevel: numeric("phosphorus_level", { precision: 10, scale: 2 }).notNull(),
  potassiumLevel: numeric("potassium_level", { precision: 10, scale: 2 }).notNull(),
  irrigationType: text("irrigation_type").notNull(),
  healthScore: numeric("health_score", { precision: 5, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFarmSchema = createInsertSchema(farmsTable).omit({ createdAt: true });
export type InsertFarm = z.infer<typeof insertFarmSchema>;
export type Farm = typeof farmsTable.$inferSelect;