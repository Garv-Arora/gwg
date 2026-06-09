/**
 * Entity + relationship extraction — the "GraphRAG-lite" layer (PRD §11, §12
 * step 4). Production uses Claude Opus 4.8 with structured outputs; tests use a
 * deterministic heuristic extractor so the pipeline runs without API keys.
 *
 * The extracted graph (typed entities + relationships) is what makes retrieval
 * entity-aware: a query that names an entity pulls in its structured record and
 * one-hop relationships alongside the passages.
 */
import type { EntityType } from "@adaapt/shared";
import type Anthropic from "@anthropic-ai/sdk";
import { anthropic, MODELS } from "@adaapt/llm";

export interface CandidateEntity {
  type: EntityType;
  name: string;
  attributes?: Record<string, unknown>;
  confidence?: number;
}

export interface CandidateRelationship {
  fromName: string;
  toName: string;
  predicate: string; // "works_at", "owns", "depends_on", "contact_for", ...
}

export interface ExtractionResult {
  entities: CandidateEntity[];
  relationships: CandidateRelationship[];
}

export interface EntityExtractor {
  extract(text: string): Promise<ExtractionResult>;
}

const ENTITY_TYPES = [
  "PERSON",
  "COMPANY",
  "CLIENT",
  "PROJECT",
  "PRODUCT",
  "PROCESS",
  "POLICY",
  "PRICING_RULE",
  "OTHER",
] as const;

const EXTRACTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    entities: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          type: { type: "string", enum: ENTITY_TYPES },
          name: { type: "string" },
          attributes: { type: "object", additionalProperties: true },
          confidence: { type: "number" },
        },
        required: ["type", "name"],
      },
    },
    relationships: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          fromName: { type: "string" },
          toName: { type: "string" },
          predicate: { type: "string" },
        },
        required: ["fromName", "toName", "predicate"],
      },
    },
  },
  required: ["entities", "relationships"],
} as const;

const SYSTEM = `You extract a company's world model from a document. Identify the\
 typed entities (people, companies, clients, projects, products, processes,\
 policies, pricing rules) and the relationships between them. Only extract facts\
 stated or strongly implied by the text. Prefer precision over recall; set a\
 confidence in [0,1].`;

/** Claude Opus 4.8 extractor with structured output (production). */
export class ClaudeEntityExtractor implements EntityExtractor {
  async extract(text: string): Promise<ExtractionResult> {
    const params: Anthropic.MessageCreateParamsNonStreaming = {
      model: MODELS.STRUCTURING,
      max_tokens: 8000,
      system: SYSTEM,
      messages: [{ role: "user", content: text.slice(0, 100_000) }],
    };
    // Structured outputs: output_config.format constrains the response to the
    // schema. Attached via a localized cast until the SDK types ship the field.
    (params as unknown as Record<string, unknown>).output_config = {
      format: { type: "json_schema", schema: EXTRACTION_SCHEMA },
    };
    const res = await anthropic().messages.create(params);
    const block = res.content.find((b) => b.type === "text");
    if (!block || block.type !== "text")
      return { entities: [], relationships: [] };
    return JSON.parse(block.text) as ExtractionResult;
  }
}

/** Select the extractor from env (EXTRACTOR=heuristic|claude). */
export function entityExtractorFromEnv(): EntityExtractor {
  return process.env.EXTRACTOR === "heuristic"
    ? new HeuristicEntityExtractor()
    : new ClaudeEntityExtractor();
}

/**
 * Deterministic heuristic extractor (tests/local). Pulls capitalized
 * multi-word proper nouns as entities and links co-occurring ones — enough to
 * exercise the graph path without a model.
 */
export class HeuristicEntityExtractor implements EntityExtractor {
  async extract(text: string): Promise<ExtractionResult> {
    const matches = text.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g) ?? [];
    const names = [...new Set(matches)].slice(0, 20);
    const entities: CandidateEntity[] = names.map((name) => ({
      type: "OTHER",
      name,
      confidence: 0.4,
    }));
    const relationships: CandidateRelationship[] = [];
    for (let i = 0; i + 1 < names.length; i++) {
      relationships.push({
        fromName: names[i]!,
        toName: names[i + 1]!,
        predicate: "co_occurs_with",
      });
    }
    return { entities, relationships };
  }
}
