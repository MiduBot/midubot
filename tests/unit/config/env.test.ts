import { describe, expect, it } from "bun:test";

const model = "nvidia/nemotron-3.5-decision-8b";

function loadConfig(value?: string, token = "test") {
  const result = Bun.spawnSync({
    cmd: [process.execPath, "--no-env-file", "-e",
      'import { env } from "./src/config/env"; console.log(env.AI_MOD_DECISION_MODEL ?? env.AI_MODEL);'],
    env: {
      DISCORD_TOKEN: token,
      TURSO_CONNECTION_URL: "file::memory:",
      TURSO_AUTH_TOKEN: "test",
      AI_MODEL: "backup",
      ...(value !== undefined && { AI_MOD_DECISION_MODEL: value }),
    },
  });
  return { code: result.exitCode, output: result.stdout.toString().trim(), error: result.stderr.toString() };
}

describe("Decision startup configuration", () => {
  it("normalizes whitespace, quotes, case and the short model name", () => {
    for (const value of [model, `  "${model}"\n`, "'Nemotron-3.5-Decision-8B'"]) {
      expect(loadConfig(value)).toEqual({ code: 0, output: model, error: "" });
    }
  });

  it("uses the general model when Decision is unset or blank", () => {
    for (const value of [undefined, "", "   ", '""']) {
      expect(loadConfig(value)).toEqual({ code: 0, output: "backup", error: "" });
    }
  });

  it("warns without disclosing invalid values or preventing startup", () => {
    const result = loadConfig("private-invalid-value");
    expect(result.code).toBe(0);
    expect(result.output).toBe("backup");
    expect(result.error).toContain("AI_MOD_DECISION_MODEL");
    expect(result.error).not.toContain("private-invalid-value");
  });

  it("still rejects missing required credentials", () => {
    expect(loadConfig("invalid", "").code).not.toBe(0);
  });
});
