import "server-only";
import type { z } from "zod";
import { aiProviderName } from "@/lib/env";

/**
 * Abstraction du fournisseur d'IA : le reste de l'application ne dépend que
 * de cette interface. Changer de fournisseur = changer AI_PROVIDER.
 */
export interface StructuredRequest<T> {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  schemaName: string;
  maxTokens?: number;
}

export interface StructuredResult<T> {
  data: T;
  provider: string;
  model: string;
  inputTokens: number | null;
  outputTokens: number | null;
}

export interface AIProvider {
  readonly name: string;
  generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>>;
}

export class AIError extends Error {
  constructor(message: string, readonly kind: "config" | "refusal" | "rate_limit" | "invalid_output" | "provider") {
    super(message);
    this.name = "AIError";
  }
}

export async function getAIProvider(): Promise<AIProvider> {
  if (aiProviderName() === "openai") {
    const { OpenAIProvider } = await import("@/lib/ai/openai");
    return new OpenAIProvider();
  }
  const { AnthropicProvider } = await import("@/lib/ai/anthropic");
  return new AnthropicProvider();
}
