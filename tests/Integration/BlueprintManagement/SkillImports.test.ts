import { mkdir, readFile, readlink, rm, symlink, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";

import { runCli } from "@test/Helpers/Cli";
import { makeTempDir } from "@test/Helpers/TemporaryDirectories";
import { afterEach, expect, test } from "vitest";

const projects: string[] = [];

afterEach(async () => {
  await Promise.all(projects.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

test("init and update copy imported skills exactly and preserve removed imports", async () => {
  const project = await makeTempDir("spindle-skill-imports-");
  projects.push(project);
  const source = join(project, "custom", "review");
  const destination = join(project, ".github", "skills", "review");
  await mkdir(source, { recursive: true });
  await mkdir(join(project, ".spindle"));
  await writeFile(join(source, "SKILL.md"), "Use {{ literal }}.\n");
  await writeFile(join(source, "reference.txt"), "reference\n");
  await symlink("reference.txt", join(source, "link.txt"));
  await writeFile(
    join(project, ".spindle", "config.json"),
    JSON.stringify({ stacks: [], imports: { skills: ["custom/review", "missing/absent"] } }),
  );
  const run = (args: string[]) => runCli(project, args, process.env.PATH ?? "");
  const init = run(["init", "--stack", "typescript", "--spindle-package-manager", "pnpm"]);
  expect(init.status, init.stderr).toBe(0);
  expect(init.stderr).toContain("missing/absent");
  expect(await readFile(join(destination, "SKILL.md"), "utf8")).toBe("Use {{ literal }}.\n");
  expect(await readFile(join(destination, "link.txt"), "utf8")).toBe("reference\n");
  expect(await readlink(join(destination, "link.txt"))).toBe("reference.txt");

  await writeFile(join(destination, "local.txt"), "obsolete");
  await writeFile(join(source, "SKILL.md"), "Updated.\n");
  const update = run(["update"]);
  expect(update.status, update.stderr).toBe(0);
  expect(update.stderr).toContain("missing/absent");
  expect(await readFile(join(destination, "SKILL.md"), "utf8")).toBe("Updated.\n");
  await expect(readFile(join(destination, "local.txt"))).rejects.toMatchObject({ code: "ENOENT" });

  const remove = run(["settings", "set", "imports.skills", "[]"]);
  expect(remove.status, remove.stderr).toBe(0);
  expect(await readFile(join(destination, "SKILL.md"), "utf8")).toBe("Updated.\n");
});

test("settings copy external skills and warn when another source is invalid", async () => {
  const project = await makeTempDir("spindle-skill-external-project-");
  const shared = await makeTempDir("spindle-skill-external-source-");
  projects.push(project, shared);
  const source = join(shared, "review");
  const invalid = join(shared, "invalid");
  const destination = join(project, ".github", "skills", "review");
  await mkdir(source);
  await mkdir(invalid);
  await writeFile(join(source, "SKILL.md"), "Shared skill.\n");
  const run = (args: string[]) => runCli(project, args, process.env.PATH ?? "");
  const init = run(["init", "--stack", "typescript", "--spindle-package-manager", "pnpm"]);
  expect(init.status, init.stderr).toBe(0);
  await mkdir(destination, { recursive: true });
  await writeFile(join(destination, "local.txt"), "old");
  const result = run([
    "settings",
    "set",
    "imports.skills",
    JSON.stringify([relative(project, source), relative(project, invalid)]),
  ]);
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toContain("invalid");
  expect(await readFile(join(destination, "SKILL.md"), "utf8")).toBe("Shared skill.\n");
  await expect(readFile(join(destination, "local.txt"))).rejects.toMatchObject({ code: "ENOENT" });
});

test("imports reject duplicate and reserved names before changing the project", async () => {
  const project = await makeTempDir("spindle-skill-collision-");
  projects.push(project);
  const run = (args: string[]) => runCli(project, args, process.env.PATH ?? "");
  const init = run(["init", "--stack", "typescript", "--spindle-package-manager", "pnpm"]);
  expect(init.status, init.stderr).toBe(0);
  const configPath = join(project, ".spindle", "config.json");
  const original = await readFile(configPath, "utf8");
  for (const paths of [["first/review", "second/review"], ["custom/documentation"]]) {
    const result = run(["settings", "set", "imports.skills", JSON.stringify(paths)]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("collides");
    expect(await readFile(configPath, "utf8")).toBe(original);
  }
});

test("import settings reject absolute paths", async () => {
  const project = await makeTempDir("spindle-skill-absolute-");
  projects.push(project);
  const run = (args: string[]) => runCli(project, args, process.env.PATH ?? "");
  const init = run(["init", "--stack", "typescript", "--spindle-package-manager", "pnpm"]);
  expect(init.status, init.stderr).toBe(0);
  const result = run(["settings", "set", "imports.skills", '["/tmp/review"]']);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("relative");
});
