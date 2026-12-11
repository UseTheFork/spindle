import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { lstat, mkdir, open, readdir, rename, rm, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { Service } from "@spindle/Foundation/Service";
import { GitService } from "@spindle/Git/Services/GitService";
import {
  implementationPlanSchema,
  type ImplementationPlan,
} from "@spindle/ImplementationPlanning/Models/ImplementationPlan";
import { ProjectSettingsService } from "@spindle/Settings/Services/ProjectSettingsService";
import { Records } from "@spindle/Support/Records";

export class ImplementationPlanService extends Service {
  private get directory(): string {
    return this.app.workspacePath(".spindle/implement");
  }

  public async create(slug: string, summary: string): Promise<ImplementationPlan> {
    this.assertApplicationBooted();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error("Plan slug must be lowercase kebab-case.");
    }
    const branch = await this.branch();
    if (branch !== `implement/${slug}`) {
      throw new Error(`Create and switch to branch 'implement/${slug}' before creating the plan.`);
    }
    await this.head();
    const git = await this.app.make(GitService);
    if (git.changedPaths(this.app.workspaceRoot).length > 0) {
      throw new Error("The working tree must be clean before creating a plan.");
    }
    const ignored = git.run(
      ["check-ignore", "--no-index", "--quiet", `.spindle/implement/${slug}.json`],
      { cwd: this.app.workspaceRoot, encoding: "utf8" },
    );
    if (ignored.error) throw ignored.error;
    if (ignored.status === 0) {
      throw new Error(
        "The implementation plan path is ignored by Git; update the ignore rules first.",
      );
    }
    if (ignored.status !== 1) {
      throw new Error(`git check-ignore failed: ${ignored.stderr.trim()}`);
    }
    await this.checkDirectories(true);
    return this.withLock(async () => {
      const plans = await this.plans();
      if (plans.some((plan) => plan.slug === slug)) {
        throw new Error(`Plan '${slug}' already exists.`);
      }
      for (const plan of plans.filter((item) => item.branch === branch)) {
        if ((await this.effectivePhase(plan)) !== "complete") {
          throw new Error(`Branch '${branch}' already has an active plan.`);
        }
      }
      const plan = implementationPlanSchema.parse({
        version: 1,
        slug,
        branch,
        summary,
        steps: [],
        index: 0,
        phase: "draft",
      });
      await writeFile(this.path(plan), this.serialize(plan), { flag: "wx" });
      return plan;
    });
  }

  public async next() {
    const plan = await this.current();
    const effective = await this.effectivePhase(plan);
    const phase = plan.phase === "commit" && effective !== "commit" ? "advance" : effective;
    const index = phase === "advance" ? plan.index + 1 : plan.index;
    const step = plan.steps[index];
    const actions: Record<typeof phase, string> = {
      draft: "Load the private-plan-implementation skill to finish the draft and request approval.",
      revision: "Ask the user to approve the revised plan; then run spindle implement approve.",
      implement: "Load the private-implement-step skill and implement the current step.",
      review:
        "Ask the user to continue. Run spindle implement continue after approval, or spindle implement resume for corrections.",
      commit:
        "Commit the completed step, including the plan state, then run spindle implement next.",
      advance: "Run spindle implement advance to continue after the completed step commit.",
      documentation: "Load the documentation skill, then run spindle implement documentation-done.",
      domain: "Load the public-ref-domain-modeling skill, then run spindle implement domain-done.",
      "final-review":
        "Ask the user to approve the final commit, then run spindle implement continue.",
      "final-commit": "Commit all remaining workflow changes, then run spindle implement next.",
      complete: "The plan is complete. Leave its branch checked out.",
    };
    return {
      plan,
      phase,
      ...(step ? { step: { number: index + 1, ...step } } : {}),
      action: actions[phase],
    };
  }

  public async addStep(description: string, outcome: string): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      if (
        !["draft", "revision", "implement", "documentation", "domain", "final-review"].includes(
          plan.phase,
        )
      ) {
        throw new Error("Steps can only change while drafting or implementing a plan.");
      }
      plan.steps.push({ description: this.text(description), outcome: this.text(outcome) });
      if (plan.phase !== "draft") plan.phase = "revision";
    });
  }

  public async updateStep(
    number: number,
    description: string,
    outcome: string,
  ): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      if (!["draft", "revision", "implement"].includes(plan.phase)) {
        throw new Error("Steps can only change while drafting or implementing a plan.");
      }
      if (
        !Number.isSafeInteger(number) ||
        number < 1 ||
        number > plan.steps.length ||
        number <= plan.index
      ) {
        throw new Error("Select an existing step that has not been completed.");
      }
      plan.steps[number - 1] = { description: this.text(description), outcome: this.text(outcome) };
      if (plan.phase === "implement") plan.phase = "revision";
    });
  }

  public async approve(): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      if (plan.phase !== "draft" && plan.phase !== "revision") {
        throw new Error("There is no plan awaiting approval.");
      }
      if (plan.steps.length === 0) throw new Error("Add at least one step before approval.");
      if (plan.phase === "draft" && !(await this.matchesHead(plan))) {
        throw new Error("Commit the draft plan before recording approval.");
      }
      plan.phase = "implement";
    });
  }

  public async stepDone(): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      this.requirePhase(plan, "implement");
      plan.phase = "review";
    });
  }

  public async resume(): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      this.requirePhase(plan, "review");
      plan.phase = "implement";
    });
  }

  public async continue(): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      if (plan.phase !== "review" && plan.phase !== "final-review") {
        throw new Error("There is no completed work awaiting permission to continue.");
      }
      plan.commitBase = await this.head();
      plan.phase = plan.phase === "review" ? "commit" : "final-commit";
    });
  }

  public async advance(): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      if (plan.phase !== "commit") throw new Error("There is no step commit to advance.");
      const effective = await this.effectivePhase(plan);
      if (effective === "commit" || effective === "complete") {
        throw new Error("Commit the completed step before advancing.");
      }
      const git = await this.app.make(GitService);
      const changes = git
        .changedPaths(this.app.workspaceRoot)
        .filter((path) => path !== ".spindle/implement/.lock");
      if (changes.length > 0) {
        throw new Error("The working tree must be clean after the step commit before advancing.");
      }
      plan.index += 1;
      plan.phase = effective;
      delete plan.commitBase;
    });
  }

  public async documentationDone(): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      this.requirePhase(plan, "documentation");
      plan.phase = "domain";
    });
  }

  public async domainDone(): Promise<ImplementationPlan> {
    return this.change(async (plan) => {
      this.requirePhase(plan, "domain");
      plan.phase = "final-review";
    });
  }

  private async change(
    operation: (plan: ImplementationPlan) => Promise<void>,
  ): Promise<ImplementationPlan> {
    this.assertApplicationBooted();
    return this.withLock(async () => {
      const plan = await this.current();
      const effective = await this.effectivePhase(plan);
      if (effective === "complete") throw new Error("The plan is complete.");
      await operation(plan);
      const valid = implementationPlanSchema.parse(plan);
      await this.replace(valid);
      return valid;
    });
  }

  private async current(): Promise<ImplementationPlan> {
    this.assertApplicationBooted();
    const branch = await this.branch();
    const candidates = (await this.plans()).filter((plan) => plan.branch === branch);
    const active: ImplementationPlan[] = [];
    for (const plan of candidates) {
      if ((await this.effectivePhase(plan)) !== "complete") active.push(plan);
    }
    if (active.length > 1) throw new Error(`Branch '${branch}' has multiple active plans.`);
    if (active.length === 1) return active[0];
    if (candidates.length === 1) return candidates[0];
    if (candidates.length > 1) throw new Error(`Branch '${branch}' has multiple completed plans.`);
    throw new Error(`Branch '${branch}' has no implementation plan.`);
  }

  private async plans(): Promise<ImplementationPlan[]> {
    if (!(await this.checkDirectories(false))) return [];
    const names = await readdir(this.directory);
    const plans: ImplementationPlan[] = [];
    for (const name of names.filter((item) => item.endsWith(".json"))) {
      const path = join(this.directory, name);
      const file = await open(
        path,
        constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
      );
      let contents: string;
      try {
        if (!(await file.stat()).isFile()) throw new Error(`Expected a regular file: ${path}`);
        contents = await file.readFile("utf8");
      } finally {
        await file.close();
      }
      const plan = implementationPlanSchema.parse(JSON.parse(contents));
      if (
        `${plan.slug}.json` !== name ||
        plan.branch !== `implement/${plan.slug}` ||
        plan.index > plan.steps.length ||
        (["implement", "review", "commit", "revision"].includes(plan.phase) &&
          plan.index >= plan.steps.length) ||
        (["documentation", "domain", "final-review", "final-commit"].includes(plan.phase) &&
          (plan.steps.length === 0 || plan.index !== plan.steps.length)) ||
        ["commit", "final-commit"].includes(plan.phase) !== (plan.commitBase !== undefined)
      ) {
        throw new Error(`Invalid implementation plan '${name}'.`);
      }
      plans.push(plan);
    }
    return plans;
  }

  private async effectivePhase(
    plan: ImplementationPlan,
  ): Promise<ImplementationPlan["phase"] | "complete"> {
    if (plan.phase !== "commit" && plan.phase !== "final-commit") return plan.phase;
    const head = await this.head();
    if (head === plan.commitBase || !(await this.matchesHead(plan))) return plan.phase;
    const git = await this.app.make(GitService);
    const ancestry = git.run(["merge-base", "--is-ancestor", plan.commitBase!, head], {
      cwd: this.app.workspaceRoot,
      encoding: "utf8",
    });
    if (ancestry.error) throw ancestry.error;
    if (ancestry.status === 1)
      throw new Error("The pending commit is not descended from its recorded base.");
    if (ancestry.status !== 0) throw new Error(`git merge-base failed: ${ancestry.stderr.trim()}`);
    if (plan.phase === "final-commit") return "complete";
    if (plan.index + 1 < plan.steps.length) return "implement";
    const settings = ProjectSettingsService.requireCurrent(this.app).settings;
    return settings.documentation?.enabled !== false ? "documentation" : "domain";
  }

  private async matchesHead(plan: ImplementationPlan): Promise<boolean> {
    const git = await this.app.make(GitService);
    const path = `.spindle/implement/${plan.slug}.json`;
    const listing = git.run(["ls-tree", "--name-only", "HEAD", "--", path], {
      cwd: this.app.workspaceRoot,
      encoding: "utf8",
    });
    if (listing.error) throw listing.error;
    if (listing.status !== 0) throw new Error(`git ls-tree failed: ${listing.stderr.trim()}`);
    if (listing.stdout.trim() !== path) return false;
    const result = git.run(["show", `HEAD:${path}`], {
      cwd: this.app.workspaceRoot,
      encoding: "utf8",
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`git show failed: ${result.stderr.trim()}`);
    return result.stdout === this.serialize(plan);
  }

  private async branch(): Promise<string> {
    const git = await this.app.make(GitService);
    const result = git.run(["symbolic-ref", "--quiet", "--short", "HEAD"], {
      cwd: this.app.workspaceRoot,
      encoding: "utf8",
    });
    if (result.error) throw result.error;
    if (result.status !== 0 || !result.stdout.trim()) {
      throw new Error("An implementation plan requires a checked-out Git branch.");
    }
    return result.stdout.trim();
  }

  private async head(): Promise<string> {
    const git = await this.app.make(GitService);
    const result = git.run(["rev-parse", "--verify", "HEAD"], {
      cwd: this.app.workspaceRoot,
      encoding: "utf8",
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`git rev-parse failed: ${result.stderr.trim()}`);
    return result.stdout.trim();
  }

  private requirePhase(plan: ImplementationPlan, phase: ImplementationPlan["phase"]): void {
    if (plan.phase !== phase) throw new Error(`This action requires the '${phase}' phase.`);
  }

  private text(value: string): string {
    if (!value.trim()) throw new Error("Step description and outcome must not be empty.");
    return value.trim();
  }

  private path(plan: ImplementationPlan): string {
    return join(this.directory, `${plan.slug}.json`);
  }

  private async checkDirectories(create: boolean): Promise<boolean> {
    for (const path of [this.app.workspacePath(".spindle"), this.directory]) {
      if (create && path === this.directory) {
        try {
          await mkdir(path, { mode: 0o700 });
        } catch (error) {
          if (!Records.isRecord(error) || error.code !== "EEXIST") throw error;
        }
      }
      try {
        if (!(await lstat(path)).isDirectory()) throw new Error(`Expected a directory: ${path}`);
      } catch (error) {
        if (!create && Records.isRecord(error) && error.code === "ENOENT") return false;
        throw error;
      }
    }
    return true;
  }

  private serialize(plan: ImplementationPlan): string {
    return `${JSON.stringify(plan, null, 2)}\n`;
  }

  private async replace(plan: ImplementationPlan): Promise<void> {
    const temporary = join(this.directory, `.plan-${randomUUID()}.tmp`);
    try {
      await writeFile(temporary, this.serialize(plan), { flag: "wx" });
      await rename(temporary, this.path(plan));
    } catch (error) {
      try {
        await rm(temporary, { force: true });
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Plan update failed and temporary file cleanup failed.",
        );
      }
      throw error;
    }
  }

  private async withLock<T>(operation: () => Promise<T>): Promise<T> {
    const path = join(this.directory, ".lock");
    if (!(await this.checkDirectories(false))) {
      throw new Error("No implementation plan exists in this checkout.");
    }
    let lock;
    try {
      lock = await open(path, "wx");
    } catch (error) {
      if (Records.isRecord(error) && error.code === "EEXIST") {
        throw new Error(`Implementation plan storage is locked: ${path}`, { cause: error });
      }
      throw error;
    }
    try {
      return await operation();
    } finally {
      await lock.close();
      await unlink(path);
    }
  }
}
