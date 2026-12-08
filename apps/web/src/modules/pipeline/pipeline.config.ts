import { ConfigurationError } from "@/shared/errors/app-error";
import { StubDrafter } from "./adapters/stub-drafter";
import { StubSource } from "./adapters/stub-source";
import type { PipelineDeps } from "./pipeline.ports";

/**
 * Picks the pipeline's parts from the environment:
 * - CONTENT_PIPELINE_SOURCES: comma-separated source ids. Today only "stub".
 * - CONTENT_PIPELINE_DRAFTER: today only "stub".
 * Real sources and a real model plug in here once their accounts exist.
 * The stubs make test drafts, so they are refused in production.
 */
export function getPipelineDeps(env: NodeJS.ProcessEnv = process.env): PipelineDeps {
  const sourceIds = (env.CONTENT_PIPELINE_SOURCES ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const drafterId = env.CONTENT_PIPELINE_DRAFTER?.trim();
  if (sourceIds.length === 0 || !drafterId) {
    throw new ConfigurationError(
      "The AI content pipeline is not set up. Set CONTENT_PIPELINE_SOURCES and CONTENT_PIPELINE_DRAFTER.",
    );
  }
  const usesStub = sourceIds.includes("stub") || drafterId === "stub";
  if (usesStub && env.NODE_ENV === "production") {
    throw new ConfigurationError(
      "The stub pipeline parts make test drafts and can't run in production.",
    );
  }

  const sources = sourceIds.map((id) => {
    if (id === "stub") return new StubSource();
    throw new ConfigurationError(`Unknown pipeline source "${id}".`);
  });
  if (drafterId !== "stub")
    throw new ConfigurationError(`Unknown pipeline drafter "${drafterId}".`);
  return { sources, drafter: new StubDrafter() };
}
