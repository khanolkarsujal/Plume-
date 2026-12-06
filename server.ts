import { config as loadEnv } from "dotenv";

loadEnv();
import express, { Request, Response } from "express";
import next from "next";
import {
  InvestigateInputSchema,
  investigateCarbonMapperHistorical,
  investigateNasaEmit,
  investigateUnepMars,
  runFullInvestigation,
} from "./src/server/investigation";
import {
  getLifecycleRecord,
  saveLifecycleRecord,
} from "./src/server/lifecycleStore";
import {
  AiGuidanceRequestSchema,
  generateAiGuidance,
} from "./src/server/aiGuidance";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = Number(process.env.PORT) || 3000;

const DEFAULT_UPSTREAM_BASE = "https://api.carbonmapper.org/api/v1";

function resolveUpstreamConfig(): {
  upstreamBase: string;
  upstreamOrigin: string;
  upstreamBasePath: string;
  fallbackToken?: string;
} {
  const candidate = (process.env.CARBON_MAPPER_API_BASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return {
          upstreamBase: candidate,
          upstreamOrigin: parsed.origin,
          upstreamBasePath: parsed.pathname.replace(/\/+$/, ""),
        };
      }
    } catch {
      // Fall back to default upstream URL if env var is not a valid URL
    }
    console.warn(
      "[api-backend] CARBON_MAPPER_API_BASE_URL is not a valid HTTP(S) URL; falling back to default upstream.",
    );
  }

  const parsedDefault = new URL(DEFAULT_UPSTREAM_BASE);
  const looksLikeJwt =
    candidate.split(".").length === 3 && !candidate.includes("/");
  return {
    upstreamBase: DEFAULT_UPSTREAM_BASE,
    upstreamOrigin: parsedDefault.origin,
    upstreamBasePath: parsedDefault.pathname.replace(/\/+$/, ""),
    fallbackToken: looksLikeJwt ? candidate : undefined,
  };
}

const {
  upstreamBase: UPSTREAM_BASE,
  upstreamOrigin: UPSTREAM_ORIGIN,
  upstreamBasePath: UPSTREAM_BASE_PATH,
  fallbackToken: FALLBACK_UPSTREAM_TOKEN,
} = resolveUpstreamConfig();

function getSafePublicApiBase(): string {
  const candidate = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim();
  if (candidate.startsWith("https://") || candidate.startsWith("http://")) {
    try {
      const parsed = new URL(candidate);
      const cleanPath = parsed.pathname.replace(/\/+$/, "");
      return `${parsed.origin}${cleanPath === "" ? "/api/v1" : cleanPath}`;
    } catch {
      return "/api/v1";
    }
  }
  if (candidate.startsWith("/")) {
    return candidate.replace(/\/+$/, "") || "/api/v1";
  }
  return "/api/v1";
}

async function startServer() {
  const app = next({ dev, hostname, port });
  const handle = app.getRequestHandler();

  await app.prepare();

  const server = express();
  server.disable("x-powered-by");

  server.get("/api/health", (_req: Request, res: Response) => {
    res.status(200).json({
      status: "ok",
      apiBase: getSafePublicApiBase(),
    });
  });

  const handleInvestigationRoute = async (
    req: Request,
    res: Response,
    mode: "emit" | "mars" | "historical" | "run",
  ) => {
    const rawInput = req.method === "POST" ? req.body : req.query;
    const parsed = InvestigateInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid investigation query parameters",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const serverToken =
      process.env.CARBON_MAPPER_API_TOKEN?.trim() || FALLBACK_UPSTREAM_TOKEN;
    try {
      res.setHeader("X-Content-Type-Options", "nosniff");
      if (mode === "emit") {
        const result = await investigateNasaEmit(parsed.data);
        return res.status(200).json(result);
      }
      if (mode === "mars") {
        const result = await investigateUnepMars(parsed.data);
        return res.status(200).json(result);
      }
      if (mode === "historical") {
        const result = await investigateCarbonMapperHistorical(
          parsed.data,
          UPSTREAM_BASE,
          serverToken,
        );
        return res.status(200).json(result);
      }
      const result = await runFullInvestigation(
        parsed.data,
        UPSTREAM_BASE,
        serverToken,
      );
      return res.status(200).json(result);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Investigation request failed";
      return res.status(500).json({ error: message });
    }
  };

  server.get("/api/investigate/emit", (req: Request, res: Response) =>
    handleInvestigationRoute(req, res, "emit"),
  );
  server.get("/api/investigate/mars", (req: Request, res: Response) =>
    handleInvestigationRoute(req, res, "mars"),
  );
  server.get("/api/investigate/historical", (req: Request, res: Response) =>
    handleInvestigationRoute(req, res, "historical"),
  );
  server.get("/api/investigate/run", (req: Request, res: Response) =>
    handleInvestigationRoute(req, res, "run"),
  );
  server.post(
    "/api/investigate/run",
    express.json({ limit: "100kb" }),
    (req: Request, res: Response) => handleInvestigationRoute(req, res, "run"),
  );

  server.use(
    "/api/v1",
    express.raw({ type: "*/*", limit: "10mb" }),
    async (req: Request, res: Response) => {
      try {
        const subPath = req.path || "/";
        if (
          subPath.includes("..") ||
          subPath.includes("\\") ||
          subPath.includes("//") ||
          subPath.includes("\0")
        ) {
          return res.status(400).json({ error: "Invalid API path" });
        }

        const targetUrl = new URL(`${UPSTREAM_BASE}${req.url}`);
        if (
          targetUrl.origin !== UPSTREAM_ORIGIN ||
          !targetUrl.pathname.startsWith(UPSTREAM_BASE_PATH)
        ) {
          return res.status(400).json({ error: "Invalid upstream target" });
        }

        const headers = new Headers();
        const accept = req.headers.accept;
        if (typeof accept === "string" && accept.length > 0) {
          headers.set("accept", accept);
        }

        const contentType = req.headers["content-type"];
        if (typeof contentType === "string" && contentType.length > 0) {
          headers.set("content-type", contentType);
        }

        const clientAuth = req.headers.authorization;
        const serverToken =
          process.env.CARBON_MAPPER_API_TOKEN?.trim() ||
          FALLBACK_UPSTREAM_TOKEN;
        if (typeof clientAuth === "string" && clientAuth.length > 0) {
          headers.set("authorization", clientAuth);
        } else if (serverToken) {
          headers.set("authorization", `Bearer ${serverToken}`);
        }

        const hasBody =
          req.method !== "GET" &&
          req.method !== "HEAD" &&
          Buffer.isBuffer(req.body) &&
          req.body.length > 0;

        const upstream = await fetch(targetUrl.toString(), {
          method: req.method,
          headers,
          body: hasBody ? new Uint8Array(req.body) : undefined,
          signal: AbortSignal.timeout(30000),
        });

        const upstreamContentType = upstream.headers.get("content-type");
        if (upstreamContentType) {
          res.setHeader("Content-Type", upstreamContentType);
        }

        const contentDisposition = upstream.headers.get("content-disposition");
        if (contentDisposition) {
          res.setHeader("Content-Disposition", contentDisposition);
        }

        const cacheControl = upstream.headers.get("cache-control");
        if (cacheControl) {
          res.setHeader("Cache-Control", cacheControl);
        }

        res.setHeader("X-Content-Type-Options", "nosniff");

        const payload = Buffer.from(await upstream.arrayBuffer());
        return res.status(upstream.status).send(payload);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unknown upstream error";
        console.error("[api-backend] proxy failure:", message);
        return res
          .status(502)
          .json({ error: "Failed to reach Carbon Mapper API" });
      }
    },
  );

  server.get("/api/lifecycle/:id", async (req: Request, res: Response) => {
    try {
      const record = await getLifecycleRecord(String(req.params.id));
      if (!record) {
        return res.status(404).json({ error: "Lifecycle record not found" });
      }
      return res.status(200).json(record);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load lifecycle record";
      return res.status(400).json({ error: message });
    }
  });

  server.put(
    "/api/lifecycle/:id",
    express.json({ limit: "512kb" }),
    async (req: Request, res: Response) => {
      try {
        if (!req.body || typeof req.body !== "object") {
          return res.status(400).json({ error: "Invalid lifecycle payload" });
        }
        const saved = await saveLifecycleRecord(
          String(req.params.id),
          req.body,
        );
        return res.status(200).json(saved);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to save lifecycle record";
        return res.status(400).json({ error: message });
      }
    },
  );

  server.post(
    '/api/ai/guidance',
    express.json({ limit: '64kb' }),
    async (req: Request, res: Response) => {
      const parsed = AiGuidanceRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Invalid AI guidance request payload',
          details: parsed.error.flatten(),
        });
      }

      try {
        const guidance = await generateAiGuidance(parsed.data);
        return res.status(200).json(guidance);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to generate AI guidance';
        return res.status(502).json({ error: message });
      }
    }
  );

  server.use((req: Request, res: Response) => handle(req, res));

  server.listen(port, hostname, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
