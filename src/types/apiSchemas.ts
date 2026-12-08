import { z } from "zod";

const nullableNumber = z.number().nullable();

export const LifecycleRecordSchema = z
  .object({
    id: z.string().min(1),
    currentStage: z.enum([
      "Indication",
      "Confirmation",
      "Repair",
      "Validation",
    ]),
    indication: z
      .object({
        plumeId: z.string(),
        sourceAttribution: z.string(),
        fetchTimestampUtc: z.string(),
        observationTimestampUtc: z.string().nullable(),
        longitude: z.number(),
        latitude: z.number(),
        emissionRateKgHr: nullableNumber,
        uncertaintyKgHr: nullableNumber,
        windSpeedMs: nullableNumber,
        satelliteEvidence: z.array(z.unknown()),
        isSimulated: z.boolean(),
      })
      .passthrough()
      .nullable(),
    confirmation: z
      .object({
        inspectionDateUtc: z.string(),
        technician: z.string(),
        inspectionMethod: z.string(),
        outcome: z.enum([
          "Confirmed active leak",
          "Not active at the time of the visit",
          "False positive",
          "Unable to determine",
        ]),
        notes: z.string().nullable(),
        savedAtUtc: z.string(),
        isSimulated: z.boolean(),
      })
      .passthrough()
      .nullable(),
    repair: z
      .object({
        equipment: z.string(),
        defect: z.string(),
        inspectionDateUtc: z.string(),
        technician: z.string(),
        actionTaken: z.enum(["repaired", "deferred"]),
        deferralReason: z.string().nullable(),
        safetyAcknowledged: z.boolean(),
        maintenanceReviewedBy: z.string().nullable(),
        postRepairMethod: z.string().nullable(),
        postRepairDateUtc: z.string().nullable(),
        postRepairValue: nullableNumber,
        postRepairUnit: z.string().nullable(),
        postRepairEvidenceStatus: z.enum(["recorded", "missing"]),
        savedAtUtc: z.string(),
        isSimulated: z.boolean(),
      })
      .passthrough()
      .nullable(),
    validation: z
      .object({
        verdict: z.enum([
          "Verified",
          "Partly verified",
          "Not verified",
          "Needs data",
        ]),
        evidenceReasons: z.array(z.string()),
        satelliteFollowUp: z.array(z.unknown()),
        reviewerName: z.string().nullable(),
        reviewDateUtc: z.string().nullable(),
        reviewDecision: z.enum(["close", "monitor", "re_inspect"]).nullable(),
        reviewRationale: z.string().nullable(),
        savedAtUtc: z.string(),
      })
      .passthrough()
      .nullable(),
    createdAtUtc: z.string(),
    updatedAtUtc: z.string(),
  })
  .passthrough();

export const InvestigationRunSchema = z
  .object({
    selectedPlume: z.object({
      plumeId: z.string(),
      sourceName: z.string(),
      latitude: z.number(),
      longitude: z.number(),
      timestamp: z.string(),
      instrumentCode: z.string(),
    }),
    searchRadiusKm: z.number(),
    investigatedAt: z.string(),
    sources: z
      .object({
        nasaEmit: z.object({}).passthrough(),
        unepMars: z.object({}).passthrough(),
        cmHistorical: z.object({}).passthrough(),
      })
      .passthrough(),
    conclusion: z.object({}).passthrough(),
    sourceReferences: z.array(z.object({}).passthrough()),
    dataAvailabilityAndLimitations: z.array(z.string()),
  })
  .passthrough();
