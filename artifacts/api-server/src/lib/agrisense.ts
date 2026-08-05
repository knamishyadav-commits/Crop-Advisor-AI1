import { and, desc, eq } from "drizzle-orm";
import {
  advisoriesTable,
  db,
  diagnosticsTable,
  farmsTable,
  simulationLogsTable,
} from "@workspace/db";
import {
  AnalyzeDiagnosticBody,
  CreateFarmBody,
  GenerateAdvisoryBody,
  RunSimulationBody,
  UpdateFarmBody,
} from "@workspace/api-zod";
import type {
  AdvisoryInput,
  DiagnosticInput,
  FarmInput,
  FarmUpdate,
  SimulationInput,
} from "@workspace/api-zod";

type FarmUpdateInput = FarmUpdate;

const asNumber = (value: string | number | null | undefined) => Number(value ?? 0);
const newId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export function formatFarm(farm: typeof farmsTable.$inferSelect) {
  return {
    id: farm.id,
    name: farm.name,
    location: farm.location,
    sizeAcres: asNumber(farm.sizeAcres),
    soilType: farm.soilType,
    soilPh: asNumber(farm.soilPh),
    nitrogenLevel: asNumber(farm.nitrogenLevel),
    phosphorusLevel: asNumber(farm.phosphorusLevel),
    potassiumLevel: asNumber(farm.potassiumLevel),
    irrigationType: farm.irrigationType,
    healthScore: asNumber(farm.healthScore),
  };
}

function formatAdvisory(advisory: typeof advisoriesTable.$inferSelect) {
  return {
    id: advisory.id,
    farmId: advisory.farmId,
    farmName: advisory.farmName,
    targetSeason: advisory.targetSeason,
    farmerGoal: advisory.farmerGoal,
    createdAt: advisory.createdAt.toISOString(),
    recommendedCrops: advisory.recommendedCrops,
    fertilizerSchedule: advisory.fertilizerSchedule,
    riskMitigation: advisory.riskMitigation,
  };
}

function formatDiagnostic(diagnostic: typeof diagnosticsTable.$inferSelect) {
  return {
    id: diagnostic.id,
    farmId: diagnostic.farmId,
    farmName: diagnostic.farmName,
    createdAt: diagnostic.createdAt.toISOString(),
    conditionName: diagnostic.conditionName,
    category: diagnostic.category,
    confidenceScore: asNumber(diagnostic.confidenceScore),
    severity: diagnostic.severity,
    symptomsIdentified: diagnostic.symptomsIdentified,
    treatmentPlan: diagnostic.treatmentPlan,
  };
}

function formatSimulation(simulation: typeof simulationLogsTable.$inferSelect) {
  return {
    id: simulation.id,
    farmId: simulation.farmId,
    farmName: simulation.farmName,
    cropName: simulation.cropName,
    temperatureDelta: asNumber(simulation.temperatureDelta),
    rainfallDeltaPct: asNumber(simulation.rainfallDeltaPct),
    baselineYieldKgPerAcre: asNumber(simulation.baselineYieldKgPerAcre),
    simulatedYieldKgPerAcre: asNumber(simulation.simulatedYieldKgPerAcre),
    yieldChangePercentage: asNumber(simulation.yieldChangePercentage),
    projectedFinancialLossOrGainUSD: asNumber(simulation.projectedFinancialLossOrGainUsd),
    adaptationStrategy: simulation.adaptationStrategy,
    chart: simulation.chart,
  };
}

export async function listFarms() {
  const farms = await db.select().from(farmsTable).orderBy(desc(farmsTable.createdAt));
  return farms.map(formatFarm);
}

export async function getFarm(id: string) {
  const [farm] = await db.select().from(farmsTable).where(eq(farmsTable.id, id));
  return farm ? formatFarm(farm) : undefined;
}

export async function createFarm(input: FarmInput) {
  const id = newId("farm");
  const [farm] = await db
    .insert(farmsTable)
    .values({
      id,
      name: input.name,
      location: input.location,
      sizeAcres: String(input.sizeAcres),
      soilType: input.soilType,
      soilPh: String(input.soilPh),
      nitrogenLevel: String(input.nitrogenLevel),
      phosphorusLevel: String(input.phosphorusLevel),
      potassiumLevel: String(input.potassiumLevel),
      irrigationType: input.irrigationType,
      healthScore: String(calculateHealthScore(input)),
    })
    .returning();
  return formatFarm(farm);
}

function calculateHealthScore(input: {
  soilPh: number;
  nitrogenLevel: number;
  phosphorusLevel: number;
  potassiumLevel: number;
}) {
  const phScore = Math.max(0, 100 - Math.abs(6.5 - input.soilPh) * 16);
  const nutrientScore =
    Math.min(100, input.nitrogenLevel / 1.2) * 0.45 +
    Math.min(100, input.phosphorusLevel / 0.6) * 0.25 +
    Math.min(100, input.potassiumLevel / 1.2) * 0.3;
  return Math.round(phScore * 0.55 + nutrientScore * 0.45);
}

export async function updateFarm(id: string, input: FarmUpdateInput) {
  const [existing] = await db.select().from(farmsTable).where(eq(farmsTable.id, id));
  if (!existing) return undefined;
  const next = { ...formatFarm(existing), ...input };
  const [farm] = await db
    .update(farmsTable)
    .set({
      name: next.name,
      location: next.location,
      sizeAcres: String(next.sizeAcres),
      soilType: next.soilType,
      soilPh: String(next.soilPh),
      nitrogenLevel: String(next.nitrogenLevel),
      phosphorusLevel: String(next.phosphorusLevel),
      potassiumLevel: String(next.potassiumLevel),
      irrigationType: next.irrigationType,
      healthScore: String(calculateHealthScore(next)),
    })
    .where(eq(farmsTable.id, id))
    .returning();
  return formatFarm(farm);
}

export async function deleteFarm(id: string) {
  const deleted = await db.delete(farmsTable).where(eq(farmsTable.id, id)).returning({ id: farmsTable.id });
  return deleted.length > 0;
}

export async function listAdvisories() {
  const advisories = await db.select().from(advisoriesTable).orderBy(desc(advisoriesTable.createdAt));
  return advisories.map(formatAdvisory);
}

export async function getAdvisory(id: string) {
  const [advisory] = await db.select().from(advisoriesTable).where(eq(advisoriesTable.id, id));
  return advisory ? formatAdvisory(advisory) : undefined;
}

export async function generateAdvisory(input: AdvisoryInput) {
  const farm = await getFarm(input.farmId);
  if (!farm) return undefined;

  const soilBias = farm.soilPh >= 6 && farm.soilPh <= 7.3;
  const nitrogenRich = farm.nitrogenLevel >= 45;
  const recommendations = [
    {
      cropName: nitrogenRich ? "Maize" : "Sorghum",
      suitabilityScore: nitrogenRich && soilBias ? 94 : 84,
      expectedYieldPerAcreKg: nitrogenRich ? 4860 : 3620,
      biologicalReasoning: nitrogenRich
        ? "Your nitrogen reserve supports strong vegetative growth, while the balanced pH keeps phosphorus available during early root development."
        : "Sorghum is more resilient under moderate nitrogen availability and can maintain reliable grain formation with less nutrient demand.",
    },
    {
      cropName: farm.soilType.toLowerCase().includes("loam") ? "Soybean" : "Groundnut",
      suitabilityScore: soilBias ? 87 : 76,
      expectedYieldPerAcreKg: soilBias ? 2180 : 1640,
      biologicalReasoning: soilBias
        ? "A near-neutral pH and good drainage create a favorable rhizosphere for nodulation and steady pod development."
        : "This crop tolerates wider soil conditions and can help diversify the rotation while improving soil structure.",
    },
    {
      cropName: "Chickpea",
      suitabilityScore: 79,
      expectedYieldPerAcreKg: 1420,
      biologicalReasoning: "Chickpea offers a lower-water rotation option and makes use of residual moisture late in the season.",
    },
  ];
  const fertilizerSchedule = [
    {
      growthStage: "Pre-sowing",
      timingDays: -7,
      fertilizerName: "Composted farmyard manure",
      applicationRateKgPerAcre: 800,
    },
    {
      growthStage: "Emergence",
      timingDays: 14,
      fertilizerName: nitrogenRich ? "Urea 46-0-0" : "DAP 18-46-0",
      applicationRateKgPerAcre: nitrogenRich ? 38 : 52,
    },
    {
      growthStage: "Tillering / branching",
      timingDays: 35,
      fertilizerName: "Potassium sulfate 0-0-50",
      applicationRateKgPerAcre: 24,
    },
  ];
  const riskMitigation = [
    {
      riskFactor: "Heat stress during flowering",
      severity: "Moderate",
      preventiveAction: "Shift irrigation to an early morning cycle and protect flowering-stage moisture reserves.",
    },
    {
      riskFactor: farm.irrigationType === "Drip irrigation" ? "Emitter clogging" : "Uneven field moisture",
      severity: "Watch",
      preventiveAction: farm.irrigationType === "Drip irrigation"
        ? "Flush lateral lines weekly and inspect pressure at the farthest emitter."
        : "Split irrigation into shorter sets and walk the low spots after each application.",
    },
  ];
  const id = newId("adv");
  const [advisory] = await db
    .insert(advisoriesTable)
    .values({
      id,
      farmId: farm.id,
      farmName: farm.name,
      targetSeason: input.targetSeason,
      farmerGoal: input.farmerGoal,
      recommendedCrops: recommendations,
      fertilizerSchedule,
      riskMitigation,
    })
    .returning();
  return formatAdvisory(advisory);
}

export async function listDiagnostics() {
  const diagnostics = await db.select().from(diagnosticsTable).orderBy(desc(diagnosticsTable.createdAt));
  return diagnostics.map(formatDiagnostic);
}

export async function analyzeDiagnostic(input: DiagnosticInput) {
  const farm = await getFarm(input.farmId);
  if (!farm) return undefined;
  const text = (input.symptomsDescription ?? "").toLowerCase();
  const insect =
    Boolean(input.imageBase64) ||
    text.includes("curl") ||
    text.includes("aphid") ||
    text.includes("sticky");
  const conditionName = insect ? "Aphid pressure" : "Early nitrogen stress";
  const category = insect ? "Pest" : "Nutrient deficiency";
  const severity = insect ? "Moderate" : "Mild";
  const result = {
    id: newId("diag"),
    farmId: farm.id,
    farmName: farm.name,
    symptoms: input.symptomsDescription ?? "Image submitted for crop review",
    conditionName,
    category,
    confidenceScore: insect ? 91 : 84,
    severity,
    symptomsIdentified: insect
      ? ["New leaves are curling inward", "A sticky residue may be present", "Small insects cluster beneath leaves"]
      : ["Lower leaves show pale green color", "Growth is slower than expected", "Leaf veins remain slightly greener"],
    treatmentPlan: insect
      ? {
          organicControls: ["Release ladybird beetles where available", "Apply neem oil at dusk and repeat in 7 days"],
          chemicalControls: ["Use a locally approved selective insecticide only if pressure crosses the economic threshold"],
          culturalPractices: ["Remove heavily infested tips", "Control weeds that host aphids around field edges"],
        }
      : {
          organicControls: ["Top-dress with mature compost near the root zone", "Use a legume cover crop in the next rotation"],
          chemicalControls: ["Apply a measured nitrogen side-dress after confirming with a soil test"],
          culturalPractices: ["Avoid waterlogging", "Monitor new growth weekly after treatment"],
        },
  };
  const [diagnostic] = await db
    .insert(diagnosticsTable)
    .values({
      ...result,
      confidenceScore: String(result.confidenceScore),
      symptomsIdentified: result.symptomsIdentified,
      treatmentPlan: result.treatmentPlan,
    })
    .returning();
  return formatDiagnostic(diagnostic);
}

export async function runSimulation(input: SimulationInput) {
  const farm = await getFarm(input.farmId);
  if (!farm) return undefined;
  const baseline = input.cropName.toLowerCase().includes("maize") ? 4860 : input.cropName.toLowerCase().includes("soy") ? 2180 : 3620;
  const climatePenalty = input.temperatureDelta * 3.6 - input.rainfallDeltaPct * 0.14;
  const change = Math.round((Math.max(-35, Math.min(22, -climatePenalty)) + Number.EPSILON) * 10) / 10;
  const simulated = Math.round(baseline * (1 + change / 100));
  const output = {
    id: newId("sim"),
    farmId: farm.id,
    farmName: farm.name,
    cropName: input.cropName,
    temperatureDelta: input.temperatureDelta,
    rainfallDeltaPct: input.rainfallDeltaPct,
    baselineYieldKgPerAcre: baseline,
    simulatedYieldKgPerAcre: simulated,
    yieldChangePercentage: change,
    projectedFinancialLossOrGainUSD: Math.round((simulated - baseline) * farm.sizeAcres * 0.24),
    adaptationStrategy: change < -8
      ? "Prioritize heat-tolerant seed, move irrigation to dawn, and reserve a supplemental water set for flowering."
      : "Maintain the current rotation, but keep a split irrigation schedule ready if the dry signal persists.",
    chart: [
      { label: "Baseline", baseline, simulated: baseline },
      { label: "Emergence", baseline: Math.round(baseline * 0.92), simulated: Math.round(simulated * 0.92) },
      { label: "Flowering", baseline: Math.round(baseline * 0.78), simulated: Math.round(simulated * 0.75) },
      { label: "Harvest", baseline, simulated },
    ],
  };
  const [simulation] = await db.insert(simulationLogsTable).values({
    ...output,
    temperatureDelta: String(input.temperatureDelta),
    rainfallDeltaPct: String(input.rainfallDeltaPct),
    baselineYieldKgPerAcre: String(output.baselineYieldKgPerAcre),
    simulatedYieldKgPerAcre: String(output.simulatedYieldKgPerAcre),
    yieldChangePercentage: String(output.yieldChangePercentage),
    projectedFinancialLossOrGainUsd: String(output.projectedFinancialLossOrGainUSD),
  }).returning();
  return formatSimulation(simulation);
}

export async function getDashboard() {
  const [farms, advisories, diagnostics] = await Promise.all([
    listFarms(),
    listAdvisories(),
    listDiagnostics(),
  ]);
  const totalAcres = farms.reduce((sum, farm) => sum + farm.sizeAcres, 0);
  const averageHealthScore = farms.length
    ? Math.round((farms.reduce((sum, farm) => sum + farm.healthScore, 0) / farms.length) * 10) / 10
    : 0;
  return {
    farms,
    advisories,
    diagnostics,
    latestAdvisory: advisories[0] ?? null,
    latestDiagnostic: diagnostics[0] ?? null,
    metrics: {
      totalAcres: Math.round(totalAcres * 10) / 10,
      averageHealthScore,
      recommendationsThisSeason: advisories.length,
      openRisks: advisories.reduce(
        (sum, advisory) => sum + (Array.isArray(advisory.riskMitigation) ? advisory.riskMitigation.length : 0),
        0,
      ),
    },
  };
}