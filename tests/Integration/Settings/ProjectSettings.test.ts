import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { InitCommand } from "@spindle/BlueprintManagement/Commands/InitCommand";
import { UpdateCommand } from "@spindle/BlueprintManagement/Commands/UpdateCommand";
import { Application } from "@spindle/Foundation/Application";
import { LoadProjectSettings } from "@spindle/Foundation/Bootstrap/LoadProjectSettings";
import { ProjectSettingsService } from "@spindle/Settings/Services/ProjectSettingsService";
import { serviceFixture } from "@test/Helpers/SubagentDrivenDevelopment/helpers";
import { expect, test } from "vitest";

test("configuration commands require a booted application", async () => {
  const app = new Application({ basePath: "/workspace" });
  await expect(new InitCommand(app).run([], undefined, false, undefined)).rejects.toThrow(
    "Application services can only run after the application has booted.",
  );
  await expect(new UpdateCommand(app).run()).rejects.toThrow(
    "Application services can only run after the application has booted.",
  );
});

test("configuration parsing preserves unknown data and resolves defaults", () => {
  const raw = '{"stacks":["python","python"],"variables":{"owner":""},"custom":{"enabled":true}}';
  const state = ProjectSettingsService.parse(raw);
  expect(state.status).toBe("valid");
  if (state.status !== "valid") throw new Error("Expected valid state");
  expect(state.data).toMatchObject({
    ...JSON.parse(raw),
    tooling: [],
    commit: {
      allow_body: false,
      title_max_length: 72,
      scopes_enabled: false,
      allowed_scopes: [],
      allow_breaking_changes: false,
    },
  });
  const required = ProjectSettingsService.require(state);
  expect(required.settings).toBe(state.data);
  expect(required.stacks).toBe(state.data.stacks);
});

test("configuration accepts an empty stack list and an optional tooling registry", () => {
  const state = ProjectSettingsService.parse(
    JSON.stringify({
      stacks: [],
      variables: {},
      spindle_package_manager: "pnpm",
      tooling: [{ key: "test-unit", section: "Testing", command: "pnpm test" }],
    }),
  );
  expect(state.status).toBe("valid");
  if (state.status !== "valid") throw new Error("Expected valid state");
  expect(state.data.stacks).toEqual([]);
  expect(state.data.spindle_package_manager).toBe("pnpm");
  expect(state.data.tooling).toEqual([
    { key: "test-unit", section: "Testing", command: "pnpm test" },
  ]);
});

test("update settings have opt-in defaults and accept a custom message", () => {
  const defaults = ProjectSettingsService.parse('{"stacks":[]}');
  expect(defaults.status).toBe("valid");
  if (defaults.status !== "valid") throw new Error("Expected valid state");
  expect(defaults.data.update).toEqual({
    auto_commit: false,
    commit_message: "chore: update spindle",
  });
  const custom = ProjectSettingsService.parse(
    JSON.stringify({ stacks: [], update: { auto_commit: true, commit_message: "refresh" } }),
  );
  expect(custom.status).toBe("valid");
  if (custom.status !== "valid") throw new Error("Expected valid state");
  expect(custom.data.update).toEqual({ auto_commit: true, commit_message: "refresh" });
});

test("setup completion defaults to incomplete and accepts individual checkpoints", () => {
  const defaults = ProjectSettingsService.parse('{"stacks":[]}');
  expect(defaults.status).toBe("valid");
  if (defaults.status !== "valid") throw new Error("Expected valid state");
  expect(defaults.data.setup).toBeUndefined();

  const partial = ProjectSettingsService.parse(
    JSON.stringify({
      stacks: [],
      setup: {
        conventions: true,
        tooling: true,
        glossary: true,
      },
    }),
  );
  expect(partial.status).toBe("valid");
  if (partial.status !== "valid") throw new Error("Expected valid state");
  expect(partial.data.setup).toEqual({
    conventions: true,
    tooling: true,
    glossary: true,
    constitution: false,
    documentation: false,
  });
});

test("model profiles default to enabled ordered lists and accept profile overrides", () => {
  const defaults = ProjectSettingsService.parse('{"stacks":[]}');
  expect(defaults.status).toBe("valid");
  if (defaults.status !== "valid") throw new Error("Expected valid state");
  expect(defaults.data.models).toEqual({
    enabled: true,
    profiles: {
      fast: ["gemini-3.8-flash", "auto"],
      balanced: ["gemini-3.8-flash", "auto"],
      deep: ["gemini-3.8-flash", "auto"],
    },
  });

  const overridden = ProjectSettingsService.parse(
    JSON.stringify({
      stacks: [],
      models: { enabled: false, profiles: { fast: ["custom-fast", "auto"] } },
    }),
  );
  expect(overridden.status).toBe("valid");
  if (overridden.status !== "valid") throw new Error("Expected valid state");
  expect(overridden.data.models).toEqual({
    enabled: false,
    profiles: {
      fast: ["custom-fast", "auto"],
      balanced: ["gemini-3.8-flash", "auto"],
      deep: ["gemini-3.8-flash", "auto"],
    },
  });
});

test("partial commit settings resolve defaults and preserve unknown nested fields", () => {
  const state = ProjectSettingsService.parse(
    JSON.stringify({ stacks: [], commit: { allow_body: true, extension: "kept" } }),
  );
  expect(state.status).toBe("valid");
  if (state.status !== "valid") throw new Error("Expected valid state");
  expect(state.data.commit).toMatchObject({
    allow_body: true,
    title_max_length: 72,
    scopes_enabled: false,
    allowed_scopes: [],
    allow_breaking_changes: false,
    extension: "kept",
  });
});

test("invalid JSON retains its original text and SyntaxError separately from command messaging", () => {
  const state = ProjectSettingsService.parse("{");
  expect(state.status).toBe("invalid");
  if (state.status !== "invalid") throw new Error("Expected invalid state");
  expect(state.data).toBe("{");
  expect(state.error).toBeInstanceOf(SyntaxError);
  expect(() => ProjectSettingsService.require(state)).toThrow(
    ".spindle/config.json is not valid JSON. Fix .spindle/config.json",
  );
});

test.each([
  null,
  { stacks: [1], variables: {} },
  { stacks: ["python"], spindle_package_manager: "" },
  { stacks: ["python"], spindle_package_manager: "pnpm\nrun" },
  { stacks: [], models: { profiles: { fast: [] } } },
  { stacks: [], models: { profiles: { fast: [""] } } },
  { stacks: [], update: { commit_message: "  " } },
  { stacks: [], update: { commit_message: "line\nline" } },
  { stacks: [], update: { commit_message: "bad\0message" } },
  { stacks: [], update: { auto_commit: "true" } },
  {
    stacks: [],
    variables: {},
    tooling: [{ key: "bad key", section: "Testing", command: "pnpm test" }],
  },
  {
    stacks: [],
    variables: {},
    tooling: [
      { key: "duplicate", section: "Testing", command: "pnpm test" },
      { key: "duplicate", section: "Testing", command: "pnpm test --watch" },
    ],
  },
])("schema-invalid configuration remains inspectable without injecting defaults: %j", (data) => {
  const state = ProjectSettingsService.parse(JSON.stringify(data));
  expect(state.status).toBe("invalid");
  if (state.status !== "invalid") throw new Error("Expected invalid state");
  expect(state.data).toEqual(data);
  expect(state.reason).toContain("malformed");
});

test("unsupported and empty stack IDs retain the existing validation errors", () => {
  for (const stack of ["", "unsupported"]) {
    const state = ProjectSettingsService.parse(JSON.stringify({ stacks: [stack], variables: {} }));
    expect(() => ProjectSettingsService.require(state)).toThrow(
      `Invalid stack '${stack}'. Supported stacks: php-laravel, python, typescript.`,
    );
    if (state.status !== "invalid") throw new Error("Expected invalid state");
    expect(() => ProjectSettingsService.require(state)).toThrow(state.error);
  }
});

test("missing configuration is absent while unexpected filesystem errors propagate", async () => {
  const { repo } = await serviceFixture();
  const directory = join(repo, ".spindle");
  mkdirSync(directory, { recursive: true });
  const path = join(directory, "missing.json");
  const absent = await ProjectSettingsService.load(path);
  expect(absent).toEqual({ status: "absent" });
  expect(() => ProjectSettingsService.require(absent)).toThrow(
    "This repository has no .spindle/config.json.",
  );
  mkdirSync(path);
  await expect(ProjectSettingsService.load(path)).rejects.toMatchObject({ code: "EISDIR" });
});

test("bootstrap binds invalid project data independently from application configuration without rewriting", async () => {
  const { repo } = await serviceFixture();
  const path = join(repo, ".spindle", "config.json");
  writeFileSync(path, '{"stacks":["unsupported"]}');
  const app = new Application({ basePath: repo });
  app.instance("path.workspace", repo);
  app.config.set("owner", "application");
  await new LoadProjectSettings().bootstrap(app);
  expect(app.value("settings.project")).toMatchObject({
    status: "invalid",
    data: { stacks: ["unsupported"] },
  });
  expect(app.config.string("owner")).toBe("application");
  expect(app.config.has("project")).toBe(false);
  expect(readFileSync(path, "utf8")).toBe('{"stacks":["unsupported"]}');
});

test("init still rejects an existing malformed file and update demands valid bootstrapped configuration", async () => {
  const { repo, app } = await serviceFixture();
  writeFileSync(join(repo, ".spindle", "config.json"), "{");
  await new LoadProjectSettings().bootstrap(app);
  await expect((await app.make(InitCommand)).run([], undefined, false, undefined)).rejects.toThrow(
    "not valid JSON",
  );
  await expect((await app.make(UpdateCommand)).run()).rejects.toThrow(
    ".spindle/config.json is not valid JSON.",
  );
});
