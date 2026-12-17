import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { SettingsService } from "@spindle/Settings/Services/SettingsService";
import { runCli, runCliInteractive } from "@test/Helpers/Cli";
import { serviceFixture } from "@test/Helpers/SubagentDrivenDevelopment/helpers";
import { makeTempDir } from "@test/Helpers/TemporaryDirectories";
import { expect, test, vi } from "vitest";

vi.setConfig({ testTimeout: 30_000 });

test("settings reads use the boot-bound snapshot", async () => {
  const { app, repo } = await serviceFixture();
  const service = new SettingsService(app);
  await writeFile(
    join(repo, ".spindle", "config.json"),
    JSON.stringify({
      stacks: ["python"],
      spindle_package_manager: "pnpm",
      commit: { allow_body: true },
    }),
  );

  await expect(service.get("commit.allow_body")).resolves.toBe(false);
});

test("init persists defaults and settings changes regenerate commit guidance", async () => {
  const project = await makeTempDir("spindle-settings-");
  const run = (args: string[]) => runCli(project, args, process.env.PATH ?? "");
  const init = run(["init", "--stack", "typescript", "--spindle-package-manager", "pnpm"]);
  expect(init.status, init.stderr).toBe(0);
  const configPath = join(project, ".spindle/config.json");
  const skillPath = join(project, ".github/skills/public-ref-commit-format/SKILL.md");
  const config = JSON.parse(await readFile(configPath, "utf8"));
  const { version } = JSON.parse(
    await readFile(new URL("../../../package.json", import.meta.url), "utf8"),
  );
  expect(config.$schema).toBe(
    `https://unpkg.com/@use-the-fork/spindle@${version}/build/spindle.schema.json`,
  );
  expect(config.commit).toEqual({
    allow_body: false,
    title_max_length: 72,
    scopes_enabled: false,
    allowed_scopes: [],
    allow_breaking_changes: false,
  });
  expect(config.models).toEqual({
    enabled: true,
    profiles: {
      fast: ["gemini-3.8-flash", "auto"],
      balanced: ["gemini-3.8-flash", "auto"],
      deep: ["gemini-3.8-flash", "auto"],
    },
  });
  expect(await readFile(skillPath, "utf8")).toContain("Use the title only");
  delete config.commit;
  delete config.tooling;
  config.extra = { preserved: true };
  await writeFile(configPath, JSON.stringify(config));
  const legacy = run(["--json", "settings", "get", "commit.allow_body"]);
  expect(JSON.parse(legacy.stdout)).toEqual({ ok: true, data: false });
  const listed = run(["--json", "settings", "list"]);
  expect(listed.status, listed.stderr).toBe(0);
  const settingDescriptions = JSON.parse(listed.stdout).data;
  expect(settingDescriptions).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        key: "commit.allow_body",
        type: "boolean",
        description: "Allow commit message bodies.",
        default: false,
      }),
      expect.objectContaining({
        key: "commit.title_max_length",
        type: "integer",
        default: 72,
        description: expect.stringContaining("minimum is 11"),
        constraints: expect.objectContaining({ minimum: 11 }),
      }),
      expect.objectContaining({
        key: "models.enabled",
        type: "boolean",
        default: true,
      }),
      expect.objectContaining({
        key: "update.auto_commit",
        type: "boolean",
        default: false,
      }),
      expect.objectContaining({
        key: "update.commit_message",
        type: "string",
        default: "chore: update spindle",
      }),
      expect.objectContaining({
        key: "models.profiles",
        type: "object",
        default: {
          fast: ["gemini-3.8-flash", "auto"],
          balanced: ["gemini-3.8-flash", "auto"],
          deep: ["gemini-3.8-flash", "auto"],
        },
      }),
      expect.objectContaining({
        key: "sdd.worktree_directory",
        type: "string",
        required: true,
        group_optional: true,
      }),
      expect.objectContaining({
        key: "sdd.setup_command",
        type: "string[]",
        description:
          "Ordered commands for each new ticket worktree; prefix plain-language instructions with Instruction:.",
        default: [],
      }),
    ]),
  );
  const humanList = run(["settings", "list"]);
  expect(humanList.status, humanList.stderr).toBe(0);
  expect(humanList.stdout).toContain("sdd.worktree_directory (string)");
  expect(humanList.stdout).toContain("Parent directory for SDD worktrees");
  expect(humanList.stdout).toContain("Constraints:");
  for (const [key, value] of [
    ["commit.allowed_scopes", '["api","user-auth"]'],
    ["commit.scopes_enabled", "true"],
    ["commit.allow_body", "true"],
    ["commit.allow_breaking_changes", "true"],
    ["commit.title_max_length", "40"],
    ["models.enabled", "false"],
    ["update.auto_commit", "true"],
    ["update.commit_message", '"chore: refresh"'],
  ]) {
    const result = run(["settings", "set", key!, value!]);
    expect(result.status, result.stderr).toBe(0);
  }
  const worktreeDirectory = join(project, "..", "worktrees");
  const setWorktreeDirectory = run([
    "settings",
    "set",
    "sdd.worktree_directory",
    JSON.stringify(worktreeDirectory),
  ]);
  expect(setWorktreeDirectory.status, setWorktreeDirectory.stderr).toBe(0);
  const setupCommands = [
    "pnpm install",
    "Instruction: Copy .env from the original checkout to the ticket worktree if it is missing there. Do not print its contents.",
  ];
  const setSetupCommands = run([
    "settings",
    "set",
    "sdd.setup_command",
    JSON.stringify(setupCommands),
  ]);
  expect(setSetupCommands.status, setSetupCommands.stderr).toBe(0);
  const skill = await readFile(skillPath, "utf8");
  expect(skill).toContain("at most 40 characters");
  expect(skill).toContain("Allowed scopes: api, user-auth");
  expect(skill).toContain("A body is optional");
  expect(skill).toContain("Mark every breaking change with !");
  expect(skill).toContain("feat(api): add login");
  const saved = JSON.parse(await readFile(configPath, "utf8"));
  expect(saved.extra).toEqual({ preserved: true });
  expect(saved.tooling).toEqual([]);
  expect(saved.models.enabled).toBe(false);
  expect(saved.update).toEqual({ auto_commit: true, commit_message: "chore: refresh" });
  expect(saved.sdd).toEqual({
    worktree_directory: worktreeDirectory,
    setup_command: setupCommands,
  });
  const result = run(["--json", "settings", "get", "commit.scopes_enabled"]);
  expect(JSON.parse(result.stdout)).toEqual({ ok: true, data: true });
  const sddSetting = run(["--json", "settings", "get", "sdd.setup_command"]);
  expect(JSON.parse(sddSetting.stdout)).toEqual({ ok: true, data: setupCommands });

  const before = await readFile(configPath, "utf8");
  const invalid = run(["settings", "set", "commit.allowed_scopes", "[]"]);
  expect(invalid.status).not.toBe(0);
  const tooShort = run(["settings", "set", "commit.title_max_length", "22"]);
  expect(tooShort.status).not.toBe(0);
  expect(await readFile(configPath, "utf8")).toBe(before);
  expect(await readFile(skillPath, "utf8")).toBe(skill);
  const minimum = run(["settings", "set", "commit.title_max_length", "23"]);
  expect(minimum.status, minimum.stderr).toBe(0);
  const examples = (await readFile(skillPath, "utf8"))
    .split("\n")
    .filter((line) => line.startsWith("- "));
  expect(examples).toHaveLength(2);
  expect(examples.every((line) => line.slice(2).length <= 23)).toBe(true);
});

test("invalid existing settings report fields and cannot be overwritten", async () => {
  const project = await makeTempDir("spindle-settings-invalid-");
  const run = (args: string[]) => runCli(project, args, process.env.PATH ?? "");
  const init = run(["init", "--stack", "python", "--spindle-package-manager", "pnpm"]);
  expect(init.status, init.stderr).toBe(0);
  const path = join(project, ".spindle/config.json");
  const config = JSON.parse(await readFile(path, "utf8"));
  config.commit.title_max_length = 1;
  const invalid = JSON.stringify(config);
  await writeFile(path, invalid);

  const result = run(["settings", "set", "commit.title_max_length", "72"]);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("commit.title_max_length");
  expect(await readFile(path, "utf8")).toBe(invalid);
});

test("init preserves unrecognized settings in an existing uninitialized configuration", async () => {
  const project = await makeTempDir("spindle-settings-legacy-");
  const configPath = join(project, ".spindle/config.json");
  await mkdir(join(project, ".github"), { recursive: true });
  await mkdir(join(project, ".spindle"), { recursive: true });
  await writeFile(configPath, JSON.stringify({ stacks: [], variables: { owner: "kept" } }));
  const result = runCli(
    project,
    ["init", "--stack", "python", "--spindle-package-manager", "pnpm"],
    process.env.PATH ?? "",
  );
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(await readFile(configPath, "utf8")).variables).toEqual({ owner: "kept" });
});

test("settings and update overwrite catalog collisions while preserving unrelated assets", async () => {
  const project = await makeTempDir("spindle-settings-update-");
  const run = (args: string[]) => runCli(project, args, process.env.PATH ?? "");
  const init = run(["init", "--stack", "python", "--spindle-package-manager", "pnpm"]);
  expect(init.status, init.stderr).toBe(0);
  const skill = join(project, ".github/skills/public-ref-commit-format/SKILL.md");
  const extra = join(project, ".github/skills/public-ref-commit-format/extra.txt");
  const custom = join(project, ".github/skills/custom/SKILL.md");
  await writeFile(skill, "---\nmetadata: [broken\n---\n");
  await writeFile(extra, "local extra");
  await mkdir(join(project, ".github/skills/custom"), { recursive: true });
  await writeFile(custom, "custom skill");
  const result = run(["update"]);
  expect(result.status, result.stderr).toBe(0);
  expect(await readFile(skill, "utf8")).toContain("Commit format");
  await expect(readFile(extra)).rejects.toMatchObject({ code: "ENOENT" });
  expect(await readFile(custom, "utf8")).toBe("custom skill");
  const enableStack = run(["settings", "set", "stacks", '["php-laravel"]']);
  expect(enableStack.status, enableStack.stderr).toBe(0);
  const phpSkill = join(project, ".github/skills/public-ref-php-laravel-framework/SKILL.md");
  expect(await readFile(phpSkill, "utf8")).toContain("laravel");
  const removeStack = run(["settings", "set", "stacks", '["python"]']);
  expect(removeStack.status, removeStack.stderr).toBe(0);
  await expect(readFile(phpSkill)).rejects.toMatchObject({ code: "ENOENT" });
});

test(
  "interactive init can enable commit settings",
  { skip: process.platform !== "linux" },
  async () => {
    const project = await makeTempDir("spindle-settings-init-");
    const result = await runCliInteractive(
      project,
      ["init", "--stack", "python", "--spindle-package-manager", "pnpm"],
      process.env.PATH ?? "",
      [
        { trigger: "Allow commit message bodies?", input: "y\r" },
        { trigger: "Maximum commit title length", input: "\r" },
        { trigger: "Require commit scopes?", input: "y\r" },
        { trigger: "Select allowed commit scopes", input: ` ${"\u001b[B".repeat(9)} \r` },
        { trigger: "Allow breaking-change notation?", input: "y\r" },
        { trigger: "Let Spindle manage VS Code integration?", input: "\r" },
      ],
    );
    expect(result.status, result.stdout + result.stderr).toBe(0);
    const config = JSON.parse(await readFile(join(project, ".spindle/config.json"), "utf8"));
    expect(config.commit).toEqual({
      allow_body: true,
      title_max_length: 72,
      scopes_enabled: true,
      allowed_scopes: ["api", "ui"],
      allow_breaking_changes: true,
    });
  },
);

test(
  "interactive init accepts custom scopes and requests a suitable title limit",
  { skip: process.platform !== "linux" },
  async () => {
    const project = await makeTempDir("spindle-settings-custom-scopes-");
    await mkdir(join(project, ".spindle"));
    await writeFile(
      join(project, ".spindle/config.json"),
      JSON.stringify({ stacks: [], commit: { title_max_length: 14 } }),
    );
    const result = await runCliInteractive(
      project,
      ["init", "--stack", "python", "--spindle-package-manager", "pnpm"],
      process.env.PATH ?? "",
      [
        { trigger: "Allow commit message bodies?", input: "\r" },
        { trigger: "Allow breaking-change notation?", input: "\r" },
        { trigger: "Maximum commit title length", input: "\r" },
        { trigger: "Require commit scopes?", input: "y\r" },
        { trigger: "Select allowed commit scopes", input: `${"\u001b[B".repeat(10)} \r` },
        { trigger: "Custom scopes", input: "bad scope\r" },
        {
          trigger: "Enter distinct lowercase kebab-case scopes.",
          input: `${"\u007f".repeat(9)}billing-api\r`,
        },
        {
          trigger: "Maximum commit title length for selected scopes",
          input: "\u007f\u007f20\r",
        },
        { trigger: "Enter an integer of at least 24.", input: "\u007f\u007f24\r" },
        { trigger: "Let Spindle manage VS Code integration?", input: "\r" },
      ],
    );
    expect(result.status, result.stdout + result.stderr).toBe(0);
    const config = JSON.parse(await readFile(join(project, ".spindle/config.json"), "utf8"));
    expect(config.commit).toMatchObject({
      scopes_enabled: true,
      allowed_scopes: ["billing-api"],
      title_max_length: 24,
    });
  },
);

test(
  "interactive init retains previously configured custom scopes",
  { skip: process.platform !== "linux" },
  async () => {
    const project = await makeTempDir("spindle-settings-existing-scopes-");
    await mkdir(join(project, ".spindle"));
    await writeFile(
      join(project, ".spindle/config.json"),
      JSON.stringify({
        stacks: [],
        commit: { scopes_enabled: true, allowed_scopes: ["legacy-service"] },
      }),
    );
    const result = await runCliInteractive(
      project,
      ["init", "--stack", "python", "--spindle-package-manager", "pnpm"],
      process.env.PATH ?? "",
      [
        { trigger: "Allow commit message bodies?", input: "\r" },
        { trigger: "Allow breaking-change notation?", input: "\r" },
        { trigger: "Maximum commit title length", input: "\r" },
        { trigger: "Require commit scopes?", input: "\r" },
        { trigger: "Select allowed commit scopes", input: "\r" },
        { trigger: "Let Spindle manage VS Code integration?", input: "\r" },
      ],
    );
    expect(result.status, result.stdout + result.stderr).toBe(0);
    const config = JSON.parse(await readFile(join(project, ".spindle/config.json"), "utf8"));
    expect(config.commit.allowed_scopes).toEqual(["legacy-service"]);
  },
);

test(
  "interactive settings walks through known settings",
  { skip: process.platform !== "linux" },
  async () => {
    const project = await makeTempDir("spindle-settings-interactive-");
    const init = runCli(
      project,
      ["init", "--stack", "python", "--spindle-package-manager", "pnpm"],
      process.env.PATH ?? "",
    );
    expect(init.status, init.stderr).toBe(0);
    const result = await runCliInteractive(project, ["settings"], process.env.PATH ?? "", [
      { trigger: "Which stacks does this project use?", input: "\r" },
      { trigger: "Spindle package-manager command", input: "\r" },
      { trigger: "Manage tooling entries", input: "\x1b[B\r" },
      { trigger: "Tooling key", input: "check\r" },
      { trigger: "Tooling section", input: "Testing\r" },
      { trigger: "Tooling command", input: "pnpm test\r" },
      { trigger: "Tooling description", input: "\r" },
      { trigger: "Continue (1 entries)", input: "\r" },
      { trigger: "Allow commit message bodies?", input: "\r" },
      { trigger: "Maximum commit title length", input: "\r" },
      { trigger: "Require commit scopes?", input: "\r" },
      { trigger: "Allow breaking-change notation?", input: "\r" },
    ]);
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain("Settings saved");
    const config = JSON.parse(await readFile(join(project, ".spindle/config.json"), "utf8"));
    expect(config.tooling).toEqual([{ key: "check", section: "Testing", command: "pnpm test" }]);
  },
);
