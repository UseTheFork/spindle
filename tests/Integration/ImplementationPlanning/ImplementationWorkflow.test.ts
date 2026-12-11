import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { runCli, runCliRaw } from "@test/Helpers/Cli";
import { makeTempDir } from "@test/Helpers/TemporaryDirectories";
import matter from "gray-matter";
import { expect, test } from "vitest";

test("installs the public entry skill and its private workflow skills", async () => {
  const project = await makeTempDir();
  const result = runCli(
    project,
    ["init", "--stack", "python", "--spindle-package-manager", "pnpm"],
    process.env.PATH ?? "",
  );
  expect(result.status, result.stderr).toBe(0);
  for (const [name, invocable] of [
    ["implement", true],
    ["private-plan-implementation", false],
    ["private-implement-step", false],
  ] as const) {
    const skill = matter(
      await readFile(join(project, ".github", "skills", name, "SKILL.md"), "utf8"),
    );
    expect(skill.data["user-invocable"]).toBe(invocable);
    expect(skill.content).toContain("pnpm spindle implement");
    expect(skill.content).not.toContain("{{ computed.spindle_package_manager }}");
  }
}, 60_000);

test("tracks approvals, commits, revisions, resumption, and final stages on the plan branch", async () => {
  const project = await makeTempDir();
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: project, encoding: "utf8" }).trim();
  git("init", "-q");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
  await mkdir(join(project, ".spindle"));
  await writeFile(join(project, ".spindle", "config.json"), '{"stacks":["typescript"]}\n');
  git("add", ".");
  git("commit", "-qm", "Initial");
  const original = git("branch", "--show-current");
  git("switch", "-qc", "implement/example");
  const invoke = (...args: string[]) =>
    runCliRaw(project, ["--json", "implement", ...args], process.env.PATH ?? "");
  const success = (...args: string[]) => {
    const result = invoke(...args);
    expect(result.status, result.stderr).toBe(0);
    return JSON.parse(result.stdout).data;
  };
  const failure = (...args: string[]) => {
    const result = invoke(...args);
    expect(result.status).not.toBe(0);
    return result.stderr;
  };
  const commit = (message: string) => {
    git("add", ".");
    git("commit", "-qm", message);
  };

  success("create", "--slug", "example", "--summary", "Implement example");
  expect(success("next").action).toContain("private-plan-implementation");
  success("step", "add", "--description", "First milestone", "--outcome", "First outcome");
  success("step", "add", "--description", "Second milestone", "--outcome", "Second outcome");
  expect(failure("approve")).toContain("Commit the draft");
  expect(failure("done")).toContain("requires the 'implement' phase");
  commit("Draft");
  success("approve");
  expect(success("next")).toMatchObject({
    phase: "implement",
    step: { number: 1, description: "First milestone" },
  });
  success("done");
  success("resume");
  success("done");
  success("continue");
  expect(success("next").phase).toBe("commit");
  expect(failure("done")).toContain("requires the 'implement' phase");
  git("commit", "--allow-empty", "-qm", "Unrelated commit");
  expect(success("next").phase).toBe("commit");
  await writeFile(join(project, "first.txt"), "first");
  git("add", ".spindle/implement/example.json");
  git("commit", "-qm", "State only");
  expect(success("next").phase).toBe("advance");
  expect(failure("done")).toContain("requires the 'implement' phase");
  expect(failure("advance")).toContain("working tree must be clean");
  git("add", "first.txt");
  git("commit", "-qm", "First");
  success("advance");
  expect(success("next")).toMatchObject({
    phase: "implement",
    step: { number: 2, description: "Second milestone" },
  });
  success(
    "step",
    "update",
    "--number",
    "2",
    "--description",
    "Revised milestone",
    "--outcome",
    "Revised outcome",
  );
  expect(success("next").phase).toBe("revision");
  expect(failure("done")).toContain("requires the 'implement' phase");
  success("approve");
  success("done");
  success("continue");
  expect(success("next").phase).toBe("commit");
  await writeFile(join(project, "second.txt"), "second");
  commit("Second");
  expect(success("next").phase).toBe("advance");
  success("advance");
  expect(success("next").phase).toBe("documentation");
  success("step", "add", "--description", "Follow-up", "--outcome", "Follow-up outcome");
  expect(success("next").phase).toBe("revision");
  success("approve");
  expect(success("next")).toMatchObject({
    phase: "implement",
    step: { number: 3, description: "Follow-up" },
  });
  success("done");
  success("continue");
  commit("Follow-up");
  success("advance");
  expect(success("next").phase).toBe("documentation");
  success("documentation-done");
  expect(success("next").phase).toBe("domain");
  success("domain-done");
  expect(success("next").phase).toBe("final-review");
  success("continue");
  expect(success("next").phase).toBe("final-commit");
  commit("Final");
  expect(success("next").phase).toBe("complete");
  expect(git("status", "--porcelain")).toBe("");
  git("switch", "-q", original);
  expect(failure("next")).toContain("has no implementation plan");
  git("switch", "-q", "implement/example");
  expect(success("next").phase).toBe("complete");
  const plan = JSON.parse(
    await readFile(join(project, ".spindle", "implement", "example.json"), "utf8"),
  );
  expect(plan.steps[1].description).toBe("Revised milestone");
}, 60_000);

test("rejects a dirty checkout and skips documentation when disabled", async () => {
  const project = await makeTempDir();
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: project, encoding: "utf8" }).trim();
  git("init", "-q");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
  await mkdir(join(project, ".spindle"));
  await writeFile(
    join(project, ".spindle", "config.json"),
    '{"stacks":["typescript"],"documentation":{"enabled":false}}\n',
  );
  git("add", ".");
  git("commit", "-qm", "Initial");
  git("switch", "-qc", "implement/example");
  const invoke = (...args: string[]) =>
    runCliRaw(project, ["--json", "implement", ...args], process.env.PATH ?? "");
  await writeFile(join(project, "unrelated.txt"), "unrelated");
  expect(invoke("create", "--slug", "example", "--summary", "Example").stderr).toContain(
    "working tree must be clean",
  );
  git("add", ".");
  git("commit", "-qm", "Existing work");
  await writeFile(join(project, ".gitignore"), ".spindle/implement/\n");
  git("add", ".gitignore");
  git("commit", "-qm", "Ignore plans");
  expect(invoke("create", "--slug", "example", "--summary", "Example").stderr).toContain(
    "ignored by Git",
  );
  git("rm", "-q", ".gitignore");
  git("commit", "-qm", "Track plans");
  for (const args of [
    ["create", "--slug", "example", "--summary", "Example"],
    ["step", "add", "--description", "Work", "--outcome", "Done"],
  ]) {
    const result = invoke(...args);
    expect(result.status, result.stderr).toBe(0);
  }
  git("add", ".");
  git("commit", "-qm", "Draft");
  for (const args of [["approve"], ["done"], ["continue"]]) {
    const result = invoke(...args);
    expect(result.status, result.stderr).toBe(0);
  }
  git("add", ".");
  git("commit", "-qm", "Work");
  expect(invoke("advance").status).toBe(0);
  const result = invoke("next");
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout).data.phase).toBe("domain");
}, 60_000);
