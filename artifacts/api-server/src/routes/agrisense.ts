import { Router, type IRouter } from "express";
import {
  AnalyzeDiagnosticBody,
  CreateFarmBody,
  GenerateAdvisoryBody,
  GetFarmParams,
  GetAdvisoryParams,
  RunSimulationBody,
  UpdateFarmBody,
  UpdateFarmParams,
  DeleteFarmParams,
} from "@workspace/api-zod";
import {
  analyzeDiagnostic,
  createFarm,
  deleteFarm,
  generateAdvisory,
  getAdvisory,
  getDashboard,
  getFarm,
  listAdvisories,
  listDiagnostics,
  listFarms,
  runSimulation,
  updateFarm,
} from "../lib/agrisense";

const router: IRouter = Router();

router.get("/dashboard", async (_req, res): Promise<void> => {
  res.json(await getDashboard());
});

router.get("/farms", async (_req, res): Promise<void> => {
  res.json(await listFarms());
});

router.post("/farms", async (req, res): Promise<void> => {
  const parsed = CreateFarmBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  res.status(201).json(await createFarm(parsed.data));
});

router.get("/farms/:farmId", async (req, res): Promise<void> => {
  const parsed = GetFarmParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const farm = await getFarm(parsed.data.farmId);
  if (!farm) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  res.json(farm);
});

router.patch("/farms/:farmId", async (req, res): Promise<void> => {
  const params = UpdateFarmParams.safeParse(req.params);
  const body = UpdateFarmBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const farm = await updateFarm(params.data.farmId, body.data);
  if (!farm) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  res.json(farm);
});

router.delete("/farms/:farmId", async (req, res): Promise<void> => {
  const params = DeleteFarmParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const deleted = await deleteFarm(params.data.farmId);
  if (!deleted) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/advisories", async (_req, res): Promise<void> => {
  res.json(await listAdvisories());
});

router.post("/advisories/generate", async (req, res): Promise<void> => {
  const parsed = GenerateAdvisoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const advisory = await generateAdvisory(parsed.data);
  if (!advisory) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  res.json(advisory);
});

router.get("/advisories/:advisoryId", async (req, res): Promise<void> => {
  const parsed = GetAdvisoryParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const advisory = await getAdvisory(parsed.data.advisoryId);
  if (!advisory) {
    res.status(404).json({ error: "Advisory not found" });
    return;
  }
  res.json(advisory);
});

router.get("/diagnostics", async (_req, res): Promise<void> => {
  res.json(await listDiagnostics());
});

router.post("/diagnostics/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeDiagnosticBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (!parsed.data.symptomsDescription?.trim() && !parsed.data.imageBase64) {
    res.status(400).json({ error: "Provide symptomsDescription or imageBase64" });
    return;
  }
  const diagnostic = await analyzeDiagnostic(parsed.data);
  if (!diagnostic) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  res.json(diagnostic);
});

router.post("/simulator/run", async (req, res): Promise<void> => {
  const parsed = RunSimulationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const simulation = await runSimulation(parsed.data);
  if (!simulation) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  res.json(simulation);
});

export default router;