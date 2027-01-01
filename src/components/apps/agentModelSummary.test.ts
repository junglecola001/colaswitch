import { describe, expect, it } from "vitest";
import type { Provider } from "@/types";
import { summarizeProviderModels } from "./agentModelSummary";

const provider = (settingsConfig: Record<string, unknown>) =>
  ({ id: "test", name: "Test", settingsConfig }) as Provider;

describe("summarizeProviderModels", () => {
  it("reads the explicit Claude model and model slots", () => {
    expect(
      summarizeProviderModels(
        "claude",
        provider({
          env: {
            ANTHROPIC_MODEL: "claude-sonnet-test",
            ANTHROPIC_DEFAULT_OPUS_MODEL: "claude-opus-test",
          },
        }),
      ),
    ).toEqual({
      configuredDefault: "claude-sonnet-test",
      declaredModels: ["claude-sonnet-test", "claude-opus-test"],
    });
  });

  it("extracts the configured Codex model from TOML", () => {
    expect(
      summarizeProviderModels(
        "codex",
        provider({ config: 'model = "gpt-test"\nmodel_provider = "relay"' }),
      ),
    ).toEqual({ configuredDefault: "gpt-test", declaredModels: [] });
  });

  it("reads model names from a provider model catalog", () => {
    expect(
      summarizeProviderModels(
        "openclaw",
        provider({
          models: [
            { id: "vendor/model-a", name: "Model A" },
            { model: "vendor/model-b" },
            { name: "missing-id" },
          ],
          defaultModel: "vendor/model-a",
        }),
      ),
    ).toEqual({
      configuredDefault: "vendor/model-a",
      declaredModels: ["vendor/model-a", "vendor/model-b"],
    });
  });

  it("does not infer models from provider credentials alone", () => {
    expect(
      summarizeProviderModels(
        "gemini",
        provider({ env: { GEMINI_API_KEY: "secret" } }),
      ),
    ).toEqual({ configuredDefault: null, declaredModels: [] });
  });
});
