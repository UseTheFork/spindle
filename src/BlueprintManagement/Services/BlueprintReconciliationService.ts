import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

import {
  type CatalogDeletion,
  type CatalogSelection,
} from "@spindle/BlueprintManagement/Catalog/BlueprintCatalogOperations";
import { BlueprintCatalogPlanner } from "@spindle/BlueprintManagement/Reconciliation/BlueprintCatalogPlanner";
import {
  BlueprintRemovalCoordinator,
  type PlannedDeletionOperation,
  type PlannedMembershipCleanupOperation,
} from "@spindle/BlueprintManagement/Reconciliation/BlueprintRemovalCoordinator";
import { SkillImports } from "@spindle/BlueprintManagement/Reconciliation/SkillImports";
import { InstallationService } from "@spindle/BlueprintManagement/Services/InstallationService";
import { BlueprintFiles } from "@spindle/BlueprintManagement/Support/BlueprintFiles";
import type {
  BlueprintHandler,
  BlueprintUpdatePlan,
  PreparedBlueprintInitialization,
} from "@spindle/BlueprintManagement/Types/Blueprint";
import type {
  ConflictPolicy,
  PlannedBlueprintFile,
  PreparedBlueprintFile,
} from "@spindle/BlueprintManagement/Types/Installation";
import type {
  BlueprintOutcome,
  BlueprintReconciliationOptions,
  PlannedBlueprint,
  PlannedBlueprintDeletion,
  ReconcileOptions,
  ReconciliationPlan,
} from "@spindle/BlueprintManagement/Types/Reconciliation";
import { BlueprintVersion } from "@spindle/BlueprintManagement/Versioning/BlueprintVersion";
import type { Application } from "@spindle/Foundation/Application";
import { Service } from "@spindle/Foundation/Service";
import {
  ProjectSettingsService,
  projectSettingsPath,
} from "@spindle/Settings/Services/ProjectSettingsService";
import { ComputedContextService } from "@spindle/TemplateRendering/Computed/ComputedContextService";
import type { RenderContext } from "@spindle/TemplateRendering/Rendering/RenderText";

export class BlueprintReconciliationService extends Service {
  private installationService!: InstallationService;

  public constructor(app: Application) {
    super(app);
  }

  public override async boot(): Promise<void> {
    this.installationService = await this.app.make(InstallationService);
  }

  public async reconcile(
    handlers: readonly BlueprintHandler[],
    options: BlueprintReconciliationOptions,
  ): Promise<BlueprintOutcome[]> {
    this.assertApplicationBooted();
    const perform = () =>
      BlueprintReconciliationService.performReconciliation(
        handlers,
        {
          ...options,
          app: this.app,
          githubDirectory: this.app.workspacePath(".github"),
          blueprintSourceRoot: this.app.assetsPath("Blueprints"),
        },
        this.installationService,
      );
    if (options.settings !== undefined) {
      return ProjectSettingsService.withTemporaryState(
        this.app,
        { status: "valid", data: options.settings },
        perform,
      );
    }
    return perform();
  }

  private static willInstallBlueprint(
    blueprint: PlannedBlueprint,
    selectedNewBlueprints: Set<string>,
    decisions: Map<string, ConflictPolicy>,
  ): boolean {
    return (
      blueprint.status === "install" ||
      (blueprint.status === "new" && selectedNewBlueprints.has(blueprint.name)) ||
      ((blueprint.status === "conflict" || blueprint.status === "update") &&
        decisions.get(blueprint.name) === "overwrite")
    );
  }

  private static async prepareFiles(
    files: PlannedBlueprintFile[],
    context: RenderContext,
    handler: BlueprintHandler,
    renderedEntry?: BlueprintUpdatePlan["renderedEntry"],
  ): Promise<PreparedBlueprintFile[]> {
    const requireText =
      handler.entryFile !== undefined
        ? true
        : handler.fileTarget
          ? (file: PlannedBlueprintFile) => file.outputPath.toLowerCase().endsWith(".md")
          : false;
    if (renderedEntry === undefined) {
      return BlueprintFiles.preparePlannedBlueprintFiles(
        files,
        context,
        handler.validateMetadata,
        requireText,
      );
    }
    const prepared: PreparedBlueprintFile[] = [];
    for (const file of files) {
      if (
        file.sourcePath !== renderedEntry.sourcePath ||
        file.outputPath !== renderedEntry.outputPath
      ) {
        prepared.push(
          ...(await BlueprintFiles.preparePlannedBlueprintFiles(
            [file],
            context,
            handler.validateMetadata,
            requireText,
          )),
        );
        continue;
      }

      const bytes = await readFile(file.sourcePath);
      if (!Buffer.from(renderedEntry.sourceText, "utf8").equals(bytes)) {
        throw new Error(`Blueprint entry '${file.outputPath}' changed while planning; run again.`);
      }
      if (bytes.includes(0)) {
        prepared.push(
          ...(await BlueprintFiles.preparePlannedBlueprintFiles(
            [file],
            context,
            handler.validateMetadata,
            requireText,
          )),
        );
        continue;
      }
      handler.validateMetadata?.(file.outputPath, renderedEntry.renderedText);
      prepared.push({ ...file, renderedText: renderedEntry.renderedText });
    }
    return prepared;
  }

  private static async planReconciliation(
    handler: BlueprintHandler,
    options: ReconcileOptions,
    blueprintNames: string[],
    sourceFilesByName: Map<string, PlannedBlueprintFile[]>,
    resolveContext: () => Promise<RenderContext | undefined>,
  ): Promise<ReconciliationPlan> {
    const { mode, githubDirectory } = options;
    const destinationDirectory = handler.destinationDirectory(githubDirectory);
    const targetPath = (name: string) =>
      handler.targetPath?.(destinationDirectory, name) ?? join(destinationDirectory, name);

    const plan: PlannedBlueprint[] = [];
    for (const name of blueprintNames) {
      const target = targetPath(name);
      const installed = await BlueprintFiles.exists(target);

      if (mode === "init") {
        plan.push({ name, status: installed ? "conflict" : "install" });
        continue;
      }
      const planned = handler.planUpdate
        ? await handler.planUpdate({
            name,
            sourceFiles: sourceFilesByName.get(name)!,
            target,
            installed: false,
            resolveContext,
          })
        : { status: installed ? ("conflict" as const) : ("new" as const) };
      plan.push({
        name,
        ...planned,
        status: installed ? "update" : planned.status,
      });
    }

    const newBlueprints = plan.filter((blueprint) => blueprint.status === "new").map((b) => b.name);
    const selectedNewBlueprints = new Set(options.mode === "update" ? newBlueprints : []);

    const decisions = new Map<string, ConflictPolicy>();
    for (const blueprint of plan) {
      if (blueprint.status !== "conflict" && blueprint.status !== "update") continue;
      if (mode === "update") {
        decisions.set(blueprint.name, "overwrite");
      } else if (options.conflictPolicy !== undefined) {
        decisions.set(blueprint.name, options.conflictPolicy);
      } else if (options.chooseConflict) {
        decisions.set(blueprint.name, await options.chooseConflict(handler.kind, blueprint.name));
      } else {
        throw new Error(
          `${handler.kind} '${blueprint.name}' already exists; pass --on-conflict <overwrite|skip> to choose what to do in non-interactive runs.`,
        );
      }
    }

    const willInstall = plan.some((blueprint) =>
      BlueprintReconciliationService.willInstallBlueprint(
        blueprint,
        selectedNewBlueprints,
        decisions,
      ),
    );
    return {
      handler,
      mode,
      githubDirectory,
      destinationDirectory,
      sourceFilesByName,
      plan,
      selectedNewBlueprints,
      decisions,
      willInstall,
    };
  }

  private static async applyReconciliation(
    prepared: ReconciliationPlan,
    preparedFilesByName: Map<string, PreparedBlueprintFile[]>,
    membershipCleanupOperations: PlannedMembershipCleanupOperation[],
    installationService: InstallationService,
    recordAppliedChange: (description: string) => void,
  ): Promise<BlueprintOutcome[]> {
    const {
      handler,
      mode,
      githubDirectory,
      destinationDirectory,
      plan,
      selectedNewBlueprints,
      decisions,
    } = prepared;
    const targetPath = (name: string) =>
      handler.targetPath?.(destinationDirectory, name) ?? join(destinationDirectory, name);
    const outcomes: BlueprintOutcome[] = [];
    for (const blueprint of plan) {
      if (blueprint.status === "warning") {
        outcomes.push({
          kind: handler.kind,
          name: blueprint.name,
          status: "skipped",
          warning: blueprint.warning,
        });
        continue;
      }
      if (blueprint.status === "up-to-date") {
        outcomes.push({ kind: handler.kind, name: blueprint.name, status: "up-to-date" });
        continue;
      }
      if (blueprint.status === "new" && !selectedNewBlueprints.has(blueprint.name)) {
        outcomes.push({ kind: handler.kind, name: blueprint.name, status: "skipped" });
        continue;
      }
      if (
        (blueprint.status === "conflict" || blueprint.status === "update") &&
        decisions.get(blueprint.name) === "skip"
      ) {
        outcomes.push({ kind: handler.kind, name: blueprint.name, status: "skipped" });
        continue;
      }

      const target = targetPath(blueprint.name);
      await BlueprintFiles.assertSafeInstallPaths(
        githubDirectory,
        [blueprint.name],
        destinationDirectory,
        targetPath,
      );
      const replacing = blueprint.status === "conflict" || blueprint.status === "update";
      const replacedMembershipPaths: PlannedBlueprintDeletion[] = [];
      try {
        if (replacing && handler.entryFile === undefined && !handler.fileTarget) {
          for (const operation of membershipCleanupOperations) {
            if (operation.handler !== handler) continue;
            const pathWithinTarget = relative(target, operation.plan.target);
            if (
              pathWithinTarget === "" ||
              pathWithinTarget === ".." ||
              pathWithinTarget.startsWith(`..${sep}`)
            ) {
              continue;
            }
            if (
              await BlueprintRemovalCoordinator.validateRemovalTarget(githubDirectory, {
                ...operation,
                expectedTarget: "file",
              })
            ) {
              replacedMembershipPaths.push(operation.plan);
            }
          }
          await rm(target, { recursive: true, force: true });
          recordAppliedChange(
            `removed existing ${handler.kind} '${blueprint.name}' before replacement`,
          );
          for (const removed of replacedMembershipPaths) {
            recordAppliedChange(`removed destination-only ${handler.kind} file '${removed.path}'`);
          }
        }
        outcomes.push(
          ...replacedMembershipPaths.map((removed) => ({
            kind: handler.kind,
            name: removed.path,
            status: "removed" as const,
          })),
        );
        await mkdir(destinationDirectory, { recursive: true });
        const preparedFiles = preparedFilesByName.get(blueprint.name);
        if (preparedFiles === undefined) {
          throw new Error(
            `No prepared files are available for ${handler.kind} '${blueprint.name}'.`,
          );
        }
        await installationService.installPreparedFiles(
          preparedFiles,
          target,
          handler.entryFile,
          replacing && (handler.entryFile !== undefined || handler.fileTarget === true),
          handler.fileTarget,
          (file) => {
            if (handler.kind === "Skill") {
              recordAppliedChange(`applied Skill file '${blueprint.name}/${file.outputPath}'`);
            }
          },
        );
        const status = mode === "init" || blueprint.status === "new" ? "installed" : "updated";
        recordAppliedChange(`${status} ${handler.kind} '${blueprint.name}'`);
      } catch (error) {
        throw new Error(
          `Failed to apply ${handler.kind} '${blueprint.name}': ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      outcomes.push({
        kind: handler.kind,
        name: blueprint.name,
        status: mode === "init" || blueprint.status === "new" ? "installed" : "updated",
      });
    }

    return outcomes;
  }

  private static async performReconciliation(
    handlers: readonly BlueprintHandler[],
    options: ReconcileOptions,
    installationService: InstallationService,
  ): Promise<BlueprintOutcome[]> {
    const outcomes: BlueprintOutcome[] = [];
    let hasBlueprints = false;
    const stacks = options.settings?.stacks ?? options.context?.stacks ?? [];
    const settingsState = ProjectSettingsService.current(options.app);
    if (settingsState.status === "invalid") {
      throw new Error(
        `Cannot select Blueprints from invalid Project Settings: ${settingsState.reason}`,
      );
    }
    const documentationEnabled =
      (options.settings ?? (settingsState.status === "valid" ? settingsState.data : undefined))
        ?.documentation?.enabled !== false;
    const settings =
      options.settings ?? (settingsState.status === "valid" ? settingsState.data : undefined);
    const skillImports = await SkillImports.plan(
      options.app.workspacePath(),
      options.githubDirectory,
      settings?.imports?.skills ?? [],
    );
    outcomes.push(...skillImports.warnings);
    const collections: {
      handler: BlueprintHandler;
      names: string[];
      files: Map<string, PlannedBlueprintFile[]>;
    }[] = [];
    const initializers: {
      handler: BlueprintHandler;
      selections: CatalogSelection[];
      deletions: CatalogDeletion[];
    }[] = [];
    const deletionOperations: PlannedDeletionOperation[] = [];
    const membershipCleanupOperations: PlannedMembershipCleanupOperation[] = [];
    await BlueprintFiles.assertSafeInstallPaths(
      options.githubDirectory,
      [],
      options.githubDirectory,
    );
    const handlerPlans = await BlueprintCatalogPlanner.planBlueprintCatalogReconciliation(
      handlers,
      options.githubDirectory,
      options.blueprintSourceRoot,
      stacks,
      options.mode,
      documentationEnabled,
    );
    for (const handlerPlan of handlerPlans) {
      const { handler, selections, catalogDeletions } = handlerPlan;
      const destinationDirectory = handler.destinationDirectory(options.githubDirectory);
      const deletions = handlerPlan.deletions;
      membershipCleanupOperations.push(
        ...handlerPlan.membershipCleanup.map((plan) => ({ handler, plan })),
      );
      deletionOperations.push(...deletions.map((plan) => ({ handler, plan })));
      if (deletions.length > 0 || handlerPlan.membershipCleanup.length > 0) hasBlueprints = true;
      if (handler.prepareInitialize !== undefined) {
        if (selections.length > 0 || catalogDeletions.length > 0) {
          hasBlueprints = true;
          initializers.push({ handler, selections, deletions: catalogDeletions });
        }
        continue;
      }
      const files = new Map<string, PlannedBlueprintFile[]>();
      for (const selection of selections) {
        files.set(selection.name, selection.files);
      }
      const names = [...files.keys()];
      if (names.length === 0) continue;
      hasBlueprints = true;
      const targetPath = (name: string) =>
        handler.targetPath?.(destinationDirectory, name) ?? join(destinationDirectory, name);
      await BlueprintFiles.assertSafeInstallPaths(
        options.githubDirectory,
        names,
        destinationDirectory,
        targetPath,
      );
      if (handler.entryFile !== undefined || handler.fileTarget) {
        for (const name of names)
          await BlueprintFiles.assertSingleFileDestination(targetPath(name));
      }
      collections.push({ handler, names, files });
    }
    const plannedRemovals = [
      ...deletionOperations.map(BlueprintRemovalCoordinator.catalogRemovalOperation),
      ...membershipCleanupOperations.map(BlueprintRemovalCoordinator.membershipRemovalOperation),
    ];
    for (const operation of plannedRemovals) {
      await BlueprintRemovalCoordinator.validateRemovalTarget(options.githubDirectory, operation);
    }
    if (!hasBlueprints && options.mode === "init") {
      throw new Error("No Blueprints are available to install.");
    }
    let contextService: Promise<ComputedContextService> | undefined;
    const resolveContext = async () => {
      contextService ??= options.app.make(ComputedContextService);
      return (await contextService).resolve(
        async () => options.context ?? (await options.resolveContext?.()),
      );
    };
    const plans: ReconciliationPlan[] = [];
    for (const { handler, names, files } of collections) {
      plans.push(
        await BlueprintReconciliationService.planReconciliation(
          handler,
          options,
          names,
          files,
          resolveContext,
        ),
      );
    }
    const installing = plans.find((plan) => plan.willInstall);
    const needsContext =
      installing !== undefined ||
      initializers.some((initializer) => initializer.selections.length > 0);
    const context = needsContext ? await resolveContext() : options.context;
    if (needsContext && !context) {
      throw new Error("Cannot install Blueprints without resolved Variables.");
    }
    for (const plan of plans) {
      const targetPath = (name: string) =>
        plan.handler.targetPath?.(plan.destinationDirectory, name) ??
        join(plan.destinationDirectory, name);
      await BlueprintFiles.assertSafeInstallPaths(
        plan.githubDirectory,
        plan.plan.map((blueprint) => blueprint.name),
        plan.destinationDirectory,
        targetPath,
      );
      for (const blueprint of plan.plan) {
        if (plan.handler.entryFile !== undefined || plan.handler.fileTarget) {
          await BlueprintFiles.assertSingleFileDestination(targetPath(blueprint.name));
        }
        const selectedNew =
          blueprint.status === "install" ||
          (blueprint.status === "new" && plan.selectedNewBlueprints.has(blueprint.name));
        if (selectedNew && (await BlueprintFiles.exists(targetPath(blueprint.name)))) {
          throw new Error(
            `${plan.handler.kind} '${blueprint.name}' already exists; it appeared while planning. Run the command again to resolve the conflict.`,
          );
        }
      }
    }
    const preparedFilesByPlan = new Map<ReconciliationPlan, Map<string, PreparedBlueprintFile[]>>();
    // Capture every selected versioned entry before any supporting template can
    // mutate the shared context, and confirm the planned version still matches.
    for (const plan of plans) {
      for (const blueprint of plan.plan) {
        if (
          blueprint.status !== "update" ||
          !BlueprintReconciliationService.willInstallBlueprint(
            blueprint,
            plan.selectedNewBlueprints,
            plan.decisions,
          ) ||
          blueprint.renderedEntry !== undefined ||
          blueprint.versionedEntry === undefined
        ) {
          continue;
        }
        const { sourcePath, outputPath } = blueprint.versionedEntry;
        let renderedEntry: BlueprintUpdatePlan["renderedEntry"];
        const actual = await BlueprintVersion.readBlueprintVersion(sourcePath, context!, {
          onRendered: (sourceText, renderedText) => {
            renderedEntry = { sourcePath, outputPath, sourceText, renderedText };
          },
        });
        if (actual !== blueprint.availableVersion || renderedEntry === undefined) {
          throw new Error(
            `${plan.handler.kind} '${blueprint.name}' version changed while planning; run again.`,
          );
        }
        blueprint.renderedEntry = renderedEntry;
      }
    }
    for (const plan of plans) {
      const preparedFilesByName = new Map<string, PreparedBlueprintFile[]>();
      for (const blueprint of plan.plan) {
        if (
          !BlueprintReconciliationService.willInstallBlueprint(
            blueprint,
            plan.selectedNewBlueprints,
            plan.decisions,
          )
        )
          continue;
        preparedFilesByName.set(
          blueprint.name,
          await BlueprintReconciliationService.prepareFiles(
            plan.sourceFilesByName.get(blueprint.name)!,
            context!,
            plan.handler,
            blueprint.renderedEntry,
          ),
        );
      }
      preparedFilesByPlan.set(plan, preparedFilesByName);
    }
    const settingsWrite =
      options.mode === "init" ||
      (options.mode === "update" && options.persistSettings && options.settings)
        ? {
            path: options.app.workspacePath(projectSettingsPath),
            content: `${JSON.stringify(options.settings, null, 2)}\n`,
          }
        : undefined;
    const preparedInitializers: {
      handler: BlueprintHandler;
      initialization: PreparedBlueprintInitialization;
    }[] = [];
    try {
      for (const { handler, selections, deletions } of initializers) {
        preparedInitializers.push({
          handler,
          initialization: await handler.prepareInitialize!(
            options.githubDirectory,
            context ?? { stacks, variables: {} },
            selections,
            deletions,
          ),
        });
      }
    } catch (error) {
      await Promise.all(
        preparedInitializers.map(({ initialization }) =>
          initialization.dispose().catch(() => undefined),
        ),
      );
      throw error;
    }

    const completedChanges: string[] = [];
    const recordAppliedChange = (description: string) => completedChanges.push(description);
    try {
      if (options.mode === "update") {
        outcomes.push(
          ...(await BlueprintRemovalCoordinator.applyRemovalOperations(
            options.githubDirectory,
            deletionOperations.map(BlueprintRemovalCoordinator.catalogRemovalOperation),
            recordAppliedChange,
          )),
        );
      }
      for (const plan of plans) {
        outcomes.push(
          ...(await BlueprintReconciliationService.applyReconciliation(
            plan,
            preparedFilesByPlan.get(plan)!,
            membershipCleanupOperations,
            installationService,
            recordAppliedChange,
          )),
        );
      }
      for (const { handler, initialization } of preparedInitializers) {
        const initialized = await initialization.apply(recordAppliedChange);
        for (const name of initialized.installed) {
          outcomes.push({ kind: handler.kind, name, status: "installed" });
        }
        for (const name of initialized.removed) {
          outcomes.push({ kind: handler.kind, name, status: "removed" });
        }
      }
      if (options.mode === "init") {
        outcomes.push(
          ...(await BlueprintRemovalCoordinator.applyRemovalOperations(
            options.githubDirectory,
            deletionOperations
              .filter((operation) => operation.handler.prepareInitialize === undefined)
              .map(BlueprintRemovalCoordinator.catalogRemovalOperation),
            recordAppliedChange,
          )),
        );
      }
      outcomes.push(
        ...(await BlueprintRemovalCoordinator.applyRemovalOperations(
          options.githubDirectory,
          membershipCleanupOperations.map(BlueprintRemovalCoordinator.membershipRemovalOperation),
          recordAppliedChange,
        )),
      );
      for (const entry of skillImports.imports) {
        const outcome = await SkillImports.copy(entry, options.githubDirectory);
        outcomes.push(outcome);
        if (outcome.status !== "skipped") recordAppliedChange(`copied Skill '${entry.name}'`);
      }
      if (settingsWrite !== undefined) {
        try {
          await mkdir(options.app.workspacePath(".spindle"), { recursive: true });
          await writeFile(settingsWrite.path, settingsWrite.content);
          recordAppliedChange(`wrote Project Settings '${projectSettingsPath}'`);
        } catch (error) {
          throw new Error(
            `Failed to write Project Settings '${settingsWrite.path}': ${error instanceof Error ? error.message : String(error)}`,
            { cause: error },
          );
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const progress =
        completedChanges.length > 0 ? ` Completed changes: ${completedChanges.join(", ")}.` : "";
      throw new Error(`${message}${progress} Application stopped; rollback was not attempted.`, {
        cause: error,
      });
    } finally {
      await Promise.all(
        preparedInitializers.map(({ initialization }) =>
          initialization.dispose().catch(() => undefined),
        ),
      );
    }
    return outcomes;
  }
}
