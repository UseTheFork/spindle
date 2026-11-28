import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";

import { projectSettingsSchema } from "@spindle/Settings/Models/ProjectSettings";
import { runCli } from "@test/Helpers/Cli";
import { makeTempDir } from "@test/Helpers/TemporaryDirectories";
import { afterEach, expect, test } from "vitest";

const projects: string[] = [];

afterEach(async () => {
  await Promise.all(
    projects.splice(0).map((project) => rm(project, { recursive: true, force: true })),
  );
});

test("documentation settings are optional and update rendered guidance when configured", async () => {
  const project = await makeTempDir("spindle-documentation-settings-");
  projects.push(project);
  const run = (args: string[]) => {
    const result = runCli(project, args, process.env.PATH ?? "");
    expect(result.status, result.stderr).toBe(0);
    return result;
  };
  run(["init", "--stack", "typescript", "--spindle-package-manager", "pnpm"]);

  const settingsPath = join(project, ".spindle", "config.json");
  const settings = projectSettingsSchema.parse(JSON.parse(await readFile(settingsPath, "utf8")));
  expect(settings.documentation).toBeUndefined();

  const skillPath = join(
    project,
    ".github",
    "skills",
    "public-ref-documentation-style",
    "SKILL.md",
  );
  const initialSkill = await readFile(skillPath, "utf8");
  expect(initialSkill).toContain("Documentation settings are not configured.");
  expect(initialSkill).toContain("spindle-project-setup");

  const documentation = {
    framework: "mkdocs",
    structure: "diataxis",
    style: "gitlab",
    enable_mermaid: true,
    extra_guidelines: ["Use the product name exactly."],
  };
  run(["settings", "set", "documentation", JSON.stringify(documentation)]);

  const configuredStyleSkill = await readFile(skillPath, "utf8");
  const workflowSkillPath = join(
    project,
    ".github",
    "skills",
    "documentation-update-workflow",
    "SKILL.md",
  );
  const configuredWorkflowSkill = await readFile(workflowSkillPath, "utf8");
  for (const renderedSkill of [configuredStyleSkill, configuredWorkflowSkill]) {
    expect(renderedSkill).toContain("Framework: MkDocs");
    expect(renderedSkill).toContain("Structure: Diátaxis");
    expect(renderedSkill).toContain("Editorial style: GitLab Documentation Style Guide");
    expect(renderedSkill).toContain("Mermaid diagrams: enabled");
    expect(renderedSkill).toContain("Use the product name exactly.");
    expect(renderedSkill).not.toContain("Documentation settings are not configured.");
  }
});

test("documentation settings validate presets and allow a custom framework", () => {
  const result = projectSettingsSchema.safeParse({
    stacks: [],
    documentation: {
      framework: "custom docs tool",
      structure: "unknown-structure",
      style: "unknown-style",
      enable_mermaid: false,
    },
  });

  expect(result.success).toBe(false);

  const customFramework = projectSettingsSchema.safeParse({
    stacks: [],
    documentation: {
      framework: "Custom documentation tool",
      structure: "none",
      style: "apple",
      enable_mermaid: false,
      extra_guidelines: [],
    },
  });

  expect(customFramework.success).toBe(true);
});
