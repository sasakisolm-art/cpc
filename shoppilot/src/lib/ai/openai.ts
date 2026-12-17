import "server-only";
import OpenAI from "openai";
import { z } from "zod";
import { AIError, type AIProvider, type StructuredRequest, type StructuredResult } from "@/lib/ai/provider";

/** Fournisseur alternatif, activé avec AI_PROVIDER=openai. */
export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  private readonly model = process.env.AI_MODEL || "gpt-5";

  async generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
    if (!process.env.OPENAI_API_KEY) throw new AIError("OPENAI_API_KEY manquante.", "config");
    const client = new OpenAI();
    try {
      const completion = await client.chat.completions.create({
        model: this.model,
        messages: [
          { role: "system", content: req.system },
          { role: "user", content: req.prompt },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: req.schemaName, strict: true, schema: z.toJSONSchema(req.schema) as Record<string, unknown> },
        },
      });
      const content = completion.choices[0]?.message?.content;
      if (!content) throw new AIError("Réponse vide du service d'IA.", "invalid_output");
      const parsed = req.schema.safeParse(JSON.parse(content));
      if (!parsed.success) throw new AIError("La réponse de l'IA ne respecte pas le format attendu.", "invalid_output");
      return {
        data: parsed.data,
        provider: this.name,
        model: completion.model,
        inputTokens: completion.usage?.prompt_tokens ?? null,
        outputTokens: completion.usage?.completion_tokens ?? null,
      };
    } catch (error) {
      if (error instanceof AIError) throw error;
      if (error instanceof OpenAI.RateLimitError) throw new AIError("Le service d'IA est momentanément saturé.", "rate_limit");
      if (error instanceof OpenAI.APIError) throw new AIError(`Erreur du service d'IA (${error.status ?? "réseau"}).`, "provider");
      throw error;
    }
  }
}
