import { access, cp, lstat, mkdir, realpath, rm, stat } from "node:fs/promises";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";

import { blueprintCatalog } from "@spindle/BlueprintManagement/Catalog/BlueprintCatalogOperations";
import { BlueprintFiles } from "@spindle/BlueprintManagement/Support/BlueprintFiles";
import type { BlueprintOutcome } from "@spindle/BlueprintManagement/Types/Reconciliation";

interface SkillImport {
  source: string;
  destination: string;
  name: string;
}

export class SkillImports {
  public static async plan(
    workspace: string,
    githubDirectory: string,
    sources: readonly string[],
  ): Promise<{ imports: SkillImport[]; warnings: BlueprintOutcome[] }> {
    const destinations = new Set<string>();
    const reserved = Object.values(blueprintCatalog.skills).map((entry) => entry.path.slice(0, -1));
    const entries = sources.map((source) => {
      const sourcePath = resolve(workspace, source);
      const name = basename(sourcePath);
      if (
        destinations.has(name) ||
        reserved.some((path) => path === name || path.startsWith(`${name}/`))
      ) {
        throw new Error(`Imported skill '${source}' collides with another skill '${name}'.`);
      }
      destinations.add(name);
      return { source: sourcePath, destination: join(githubDirectory, "skills", name), name };
    });
    const imports: SkillImport[] = [];
    const warnings: BlueprintOutcome[] = [];
    for (const [index, entry] of entries.entries()) {
      try {
        if (!(await stat(entry.source)).isDirectory())
          throw new Error("Source is not a directory.");
        await access(join(entry.source, "SKILL.md"));
        if (!(await stat(join(entry.source, "SKILL.md"))).isFile()) {
          throw new Error("SKILL.md is not a regular file.");
        }
        const source = await realpath(entry.source);
        for (const other of entries) {
          const toDestination = relative(source, other.destination);
          const toSource = relative(other.destination, source);
          if (
            toDestination === "" ||
            (!toDestination.startsWith(`..${sep}`) &&
              toDestination !== ".." &&
              !isAbsolute(toDestination)) ||
            (!toSource.startsWith(`..${sep}`) && toSource !== ".." && !isAbsolute(toSource))
          )
            throw new Error("Source overlaps an import destination.");
        }
        await BlueprintFiles.assertSafeInstallPaths(githubDirectory, [entry.name]);
        imports.push(entry);
      } catch (error) {
        warnings.push({
          kind: "Skill",
          name: entry.name,
          status: "skipped",
          warning: `Skipping skill import '${sources[index]}': ${error instanceof Error ? error.message : String(error)}`,
        });
      }
    }
    return { imports, warnings };
  }

  public static async copy(entry: SkillImport, githubDirectory: string): Promise<BlueprintOutcome> {
    try {
      await BlueprintFiles.assertSafeInstallPaths(githubDirectory, [entry.name]);
      let exists = false;
      try {
        await lstat(entry.destination);
        exists = true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
      await mkdir(join(githubDirectory, "skills"), { recursive: true });
      if (exists) await rm(entry.destination, { recursive: true });
      await cp(entry.source, entry.destination, { recursive: true, verbatimSymlinks: true });
      return { kind: "Skill", name: entry.name, status: exists ? "updated" : "installed" };
    } catch (error) {
      return {
        kind: "Skill",
        name: entry.name,
        status: "skipped",
        warning: `Failed to copy skill import '${entry.source}': ${error instanceof Error ? error.message : String(error)}. The destination may be incomplete.`,
      };
    }
  }
}
