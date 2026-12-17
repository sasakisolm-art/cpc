import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { AIError, type AIProvider, type StructuredRequest, type StructuredResult } from "@/lib/ai/provider";

export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";
  private readonly model = process.env.AI_MODEL || "claude-opus-5-5";

  async generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
    if (!process.env.ANTHROPIC_API_KEY) throw new AIError("ANTHROPIC_API_KEY manquante.", "config");
    const client = new Anthropic();
    try {
      // Repli automatique côté serveur si le modèle décline la demande.
      const response = await client.beta.messages.parse({
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        model: this.model,
        max_tokens: req.maxTokens ?? 16000,
        system: req.system,
        messages: [{ role: "user", content: req.prompt }],
        output_config: { effort: "medium", format: zodOutputFormat(req.schema) },
      });
      if (response.stop_reason === "refusal") {
        throw new AIError("La génération a été refusée par le modèle pour ce contenu.", "refusal");
      }
      if (response.stop_reason === "max_tokens" || !response.parsed_output) {
        throw new AIError("La réponse de l'IA est incomplète. Réessayez.", "invalid_output");
      }
      return {
        data: response.parsed_output as T,
        provider: this.name,
        model: response.model,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      };
    } catch (error) {
      if (error instanceof AIError) throw error;
      if (error instanceof Anthropic.RateLimitError) throw new AIError("Le service d'IA est momentanément saturé. Réessayez dans un instant.", "rate_limit");
      if (error instanceof Anthropic.AuthenticationError) throw new AIError("Clé d'API Anthropic invalide.", "config");
      if (error instanceof Anthropic.APIError) throw new AIError(`Erreur du service d'IA (${error.status ?? "réseau"}).`, "provider");
      throw error;
    }
  }
}
