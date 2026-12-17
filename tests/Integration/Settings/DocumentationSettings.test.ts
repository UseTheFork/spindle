import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { projectSettingsSchema } from "@spindle/Settings/Models/ProjectSettings";
import { runCli } from "@test/Helpers/Cli";
import { makeTempDir } from "@test/Helpers/TemporaryDirectories";
import matter from "gray-matter";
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
  expect(settings.documentation?.enabled).toBe(true);
  expect(run(["settings", "list"]).stdout).toContain("documentation.enabled");

  const skillPath = join(
    project,
    ".github",
    "skills",
    "private-ref-documentation-style",
    "SKILL.md",
  );
  const initialSkill = await readFile(skillPath, "utf8");
  expect(initialSkill).toContain("Documentation settings are not configured.");
  expect(initialSkill).toContain("spindle-project-setup");
  expect(initialSkill).not.toContain("STOP; do not proceed until settings are configured");
  const setupReferencePath = join(
    project,
    ".github",
    "skills",
    "private-ref-documentation-style",
    "references",
    "documentation-setup.md",
  );
  expect(await readFile(setupReferencePath, "utf8")).toContain(
    "pnpm spindle settings set documentation",
  );

  const documentation = {
    framework: "mkdocs",
    structure: "diataxis",
    style: "gitlab",
    enable_mermaid: true,
    extra_guidelines: ["Use the product name exactly."],
  };
  run(["settings", "set", "documentation", JSON.stringify(documentation)]);

  const configuredStyleSkill = await readFile(skillPath, "utf8");
  const entrySkillPath = join(project, ".github", "skills", "documentation", "SKILL.md");
  const entrySkill = matter(await readFile(entrySkillPath, "utf8"));
  expect(entrySkill.data["user-invocable"]).toBe(true);
  expect(entrySkill.content).toContain("Load and follow the `private-workflow-documentation` skill");
  const workflowSkillPath = join(
    project,
    ".github",
    "skills",
    "private-workflow-documentation",
    "SKILL.md",
  );
  const configuredWorkflowSkill = await readFile(workflowSkillPath, "utf8");
  expect(matter(configuredWorkflowSkill).data["user-invocable"]).toBe(false);
  expect(configuredWorkflowSkill).toContain("### I. Use grill");
  for (const renderedSkill of [configuredStyleSkill, configuredWorkflowSkill]) {
    expect(renderedSkill).toContain("Framework: MkDocs");
    expect(renderedSkill).toContain("Structure: Diátaxis");
    expect(renderedSkill).toContain("Editorial style: GitLab Documentation Style Guide");
    expect(renderedSkill).toContain("Mermaid diagrams: enabled");
    expect(renderedSkill).toContain("Use the product name exactly.");
    expect(renderedSkill).not.toContain("Documentation settings are not configured.");
  }

  const setupPath = join(project, ".github", "skills", "spindle-project-setup", "SKILL.md");
  await writeFile(skillPath, `${configuredStyleSkill}\nLocal edit\n`);
  run(["settings", "set", "documentation.enabled", "false"]);
  await expect(readFile(skillPath)).rejects.toMatchObject({ code: "ENOENT" });
  await expect(readFile(entrySkillPath)).rejects.toMatchObject({ code: "ENOENT" });
  await expect(readFile(workflowSkillPath)).rejects.toMatchObject({ code: "ENOENT" });
  const disabledSetup = await readFile(setupPath, "utf8");
  expect(disabledSetup).toContain("Documentation guidance is disabled. Skip this section");
  expect(disabledSetup).not.toContain(
    "Load and follow the `private-ref-documentation-style` skill",
  );

  run(["settings", "set", "documentation.enabled", "true"]);
  expect(await readFile(skillPath, "utf8")).toContain("Framework: MkDocs");
  expect(await readFile(entrySkillPath, "utf8")).toContain("private-workflow-documentation");
  expect(await readFile(workflowSkillPath, "utf8")).toContain("Framework: MkDocs");
  const enabledSetup = await readFile(setupPath, "utf8");
  expect(enabledSetup).toContain("Load and follow the `private-ref-documentation-style` skill");
  expect(enabledSetup).not.toContain("Documentation guidance is disabled. Skip this section");
});

test("initialization respects explicitly disabled documentation", async () => {
  const project = await makeTempDir("spindle-documentation-disabled-");
  projects.push(project);
  await mkdir(join(project, ".spindle"));
  await writeFile(
    join(project, ".spindle", "config.json"),
    JSON.stringify({ stacks: [], documentation: { enabled: false } }),
  );
  const result = runCli(
    project,
    ["init", "--stack", "typescript", "--spindle-package-manager", "pnpm"],
    process.env.PATH ?? "",
  );
  expect(result.status, result.stderr).toBe(0);
  for (const name of [
    "documentation",
    "private-ref-documentation-style",
    "private-workflow-documentation",
  ]) {
    await expect(
      readFile(join(project, ".github", "skills", name, "SKILL.md")),
    ).rejects.toMatchObject({ code: "ENOENT" });
  }
  expect(
    await readFile(join(project, ".github", "skills", "spindle-project-setup", "SKILL.md"), "utf8"),
  ).toContain("Documentation guidance is disabled. Skip this section");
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
  if (customFramework.success) expect(customFramework.data.documentation?.enabled).toBe(true);
  expect(
    projectSettingsSchema.safeParse({ stacks: [], documentation: { enabled: false } }).success,
  ).toBe(true);
  expect(
    projectSettingsSchema.safeParse({ stacks: [], documentation: { framework: "mkdocs" } }).success,
  ).toBe(false);
});
