import { z } from 'zod';

export const AiGuidanceRequestSchema = z.object({
  plumeId: z.string().min(1),
  stage: z.enum(['Indication', 'Confirmation', 'Repair', 'Validation']),
  equipment: z.string().optional().nullable(),
  defect: z.string().optional().nullable(),
  emissionRateKgHr: z.number().nullable().optional(),
  windSpeedMs: z.number().nullable().optional(),
  confirmationOutcome: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  availableSources: z.array(z.string()).default([]),
});

export type AiGuidanceRequest = z.infer<typeof AiGuidanceRequestSchema>;

export const AiGuidanceResponseSchema = z.object({
  plainLanguageSummary: z.string().min(1),
  evidenceUsed: z.array(z.string()),
  missingInformation: z.array(z.string()),
  safetyCautions: z.array(z.string()),
  referencedSources: z.array(z.string()),
  guidanceOnlyNotice: z.literal(
    'Generated guidance only — not a lifecycle verdict, leak confirmation, or safety procedure.'
  ),
  generatedAtUtc: z.string(),
});

export type AiGuidanceResponse = z.infer<typeof AiGuidanceResponseSchema>;

const SYSTEM_INSTRUCTION = `You are a technical assistant for Plume, a methane lifecycle documentation tool.
Return ONLY valid JSON matching the requested schema.
Strict rules:
- NEVER confirm a leak.
- NEVER change a lifecycle stage.
- NEVER record a measurement.
- NEVER choose a validation outcome.
- NEVER calculate methane reduction or financial payback.
- NEVER replace manufacturer instructions or site safety procedures.
- NEVER invent EPA, IEA, or technical citations; only reference sources explicitly provided in availableSources.
- If a value is missing or null, list it under missingInformation instead of guessing.`;

export async function generateAiGuidance(
  input: AiGuidanceRequest
): Promise<AiGuidanceResponse> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const model = (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const promptPayload = {
    plumeId: input.plumeId,
    stage: input.stage,
    equipment: input.equipment ?? 'Not provided',
    defect: input.defect ?? 'Not provided',
    emissionRateKgHr: input.emissionRateKgHr ?? 'Not provided',
    windSpeedMs: input.windSpeedMs ?? 'Not provided',
    confirmationOutcome: input.confirmationOutcome ?? 'Not provided',
    notes: input.notes ?? 'Not provided',
    availableSources: input.availableSources,
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Summarize the context for this record and return JSON with keys: plainLanguageSummary (string), evidenceUsed (string[]), missingInformation (string[]), safetyCautions (string[]), referencedSources (string[]). Input:\n${JSON.stringify(
                promptPayload,
                null,
                2
              )}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    const errPayload = (await response.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    const detail = errPayload.error?.message ? `: ${errPayload.error.message}` : '';
    throw new Error(`Gemini API returned status ${response.status}${detail}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini API returned an empty response.');
  }

  const cleanedText = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  const parsedJson = JSON.parse(cleanedText) as Record<string, unknown>;
  const toStringList = (val: unknown): string[] =>
    Array.isArray(val) ? val.filter((item): item is string => typeof item === 'string') : [];

  return AiGuidanceResponseSchema.parse({
    plainLanguageSummary:
      typeof parsedJson.plainLanguageSummary === 'string' && parsedJson.plainLanguageSummary.trim()
        ? parsedJson.plainLanguageSummary
        : 'No summary returned by Gemini.',
    evidenceUsed: toStringList(parsedJson.evidenceUsed),
    missingInformation: toStringList(parsedJson.missingInformation),
    safetyCautions: toStringList(parsedJson.safetyCautions),
    referencedSources: toStringList(parsedJson.referencedSources),
    guidanceOnlyNotice:
      'Generated guidance only — not a lifecycle verdict, leak confirmation, or safety procedure.',
    generatedAtUtc: new Date().toISOString(),
  });
}
