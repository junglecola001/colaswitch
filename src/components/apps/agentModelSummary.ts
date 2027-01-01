import type { AppId } from "@/lib/api";
import type { Provider } from "@/types";
import { extractCodexModelName } from "@/utils/codexConfigUtils";

export interface AgentModelSummary {
  configuredDefault: string | null;
  declaredModels: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const nonEmptyString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const modelConfigKeys = new Set([
  "default",
  "primary",
  "providers",
  "model",
  "modelId",
  "model_id",
  "defaultModel",
  "default_model",
]);

function modelId(value: unknown): string | null {
  if (typeof value === "string") return nonEmptyString(value);
  if (!isRecord(value)) return null;
  return nonEmptyString(value.id) ?? nonEmptyString(value.model);
}

function declaredModelIds(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => {
      const id = modelId(entry);
      return id ? [id] : [];
    });
  }
  if (!isRecord(value)) return [];

  return Object.entries(value).flatMap(([key, entry]) => {
    if (modelConfigKeys.has(key)) return [];
    if (typeof entry === "string") return nonEmptyString(entry) ? [key] : [];
    if (!isRecord(entry)) return [];

    const hasModelIdentity =
      modelId(entry) !== null || typeof entry.name === "string";
    return hasModelIdentity ? [key] : [];
  });
}

/** Read model IDs declared in the selected provider config. */
export function summarizeProviderModels(
  app: AppId,
  provider?: Provider,
): AgentModelSummary {
  if (!provider || !isRecord(provider.settingsConfig)) {
    return { configuredDefault: null, declaredModels: [] };
  }

  const config = provider.settingsConfig;
  const env = isRecord(config.env) ? config.env : {};
  const nestedConfig = isRecord(config.config) ? config.config : {};
  const modelConfig = isRecord(config.models) ? config.models : {};
  const models = declaredModelIds(config.models);
  const envModels = Object.entries(env)
    .filter(([key]) => /(?:^|_)MODEL$/.test(key))
    .map(([, value]) => nonEmptyString(value))
    .filter((value): value is string => value !== null);
  const declaredModels = [...new Set([...models, ...envModels])];

  const directDefault =
    nonEmptyString(config.defaultModel) ??
    nonEmptyString(config.default_model) ??
    nonEmptyString(config.model) ??
    nonEmptyString(modelConfig.default) ??
    nonEmptyString(modelConfig.primary) ??
    nonEmptyString(nestedConfig.defaultModel) ??
    nonEmptyString(nestedConfig.default_model) ??
    nonEmptyString(nestedConfig.model) ??
    nonEmptyString(
      isRecord(nestedConfig.model) ? nestedConfig.model.name : undefined,
    );
  const envDefault =
    nonEmptyString(env.ANTHROPIC_MODEL) ??
    nonEmptyString(env.GEMINI_MODEL) ??
    nonEmptyString(env.COPILOT_MODEL) ??
    nonEmptyString(env.MODEL);
  const codexDefault =
    app === "codex" && typeof config.config === "string"
      ? extractCodexModelName(config.config) ?? null
      : null;

  return {
    configuredDefault: directDefault ?? envDefault ?? codexDefault,
    declaredModels,
  };
}
