/**
 * AI content pipeline module boundary.
 * Gathers candidate stories from approved sources, filters and ranks them for
 * Ghanaian SME owners, drafts Daily Pulse cards with versioned prompts, and
 * sends them to the CMS AI drafts inbox. It never publishes anything.
 */
export { runPipeline } from "./pipeline.service";
export { getPipelineDeps } from "./pipeline.config";
export type { DrafterPort, PipelineDeps, SourceItem, SourcePort } from "./pipeline.ports";
