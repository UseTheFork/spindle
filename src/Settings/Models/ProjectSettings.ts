import { readFileSync } from "node:fs";
import { isAbsolute, win32 } from "node:path";

import {
  commitSettingsSchema,
  defaultCommitSettings,
} from "@spindle/Settings/Models/CommitSettings";
import { documentationSettingsSchema } from "@spindle/Settings/Models/DocumentationSettings";
import {
  defaultModelsSettings,
  modelsSettingsSchema,
} from "@spindle/Settings/Models/ModelSettings";
import { sddSettingsSchema } from "@spindle/Settings/Models/SddSettings";
import { setupSettingsSchema } from "@spindle/Settings/Models/SetupSettings";
import {
  defaultUpdateSettings,
  updateSettingsSchema,
} from "@spindle/Settings/Models/UpdateSettings";
import {
  defaultVsCodeSettings,
  vsCodeSettingsSchema,
} from "@spindle/Settings/Models/VsCodeSettings";
import { Stacks } from "@spindle/Support/Stacks";
import { BuiltInTooling } from "@spindle/Tooling/Models/BuiltInTooling";
import { z } from "zod";

const singleLine = z.string().regex(/^(?=.*\S)[^\r\n]+$/, "Must be a non-empty single line.");
export const importsSettingsSchema = z.looseObject({
  skills: z
    .array(
      singleLine.refine(
        (path) => !isAbsolute(path) && !win32.isAbsolute(path),
        "Skill import paths must be relative to the project root.",
      ),
    )
    .default([])
    .describe("Project-relative paths to skill directories to copy during init and update."),
});
const toolingEntrySchema = z.looseObject({
  key: z
    .string()
    .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/)
    .refine(
      (key) => !BuiltInTooling.isBuiltInToolingKey(key),
      "Key is reserved for a built-in command.",
    )
    .describe("Unique key for the documented tooling command."),
  section: singleLine.describe("Section heading in the generated tooling guide."),
  command: singleLine.describe("Command to display in the generated tooling guide."),
  description: singleLine.optional().describe("Optional explanation shown in the tooling guide."),
});

export const projectSettingsSchema = z.looseObject({
  $schema: z.string().optional(),
  stacks: z
    .array(
      z
        .string()
        .refine(
          (stack) => Stacks.supported.some((supported) => supported === stack),
          "Unsupported stack.",
        )
        .meta({ enum: [...Stacks.supported] }),
    )
    .describe("Stacks used to select project Blueprints."),
  spindle_package_manager: singleLine
    .optional()
    .describe("Preferred package-manager command for generated project guidance."),
  tooling: z
    .array(toolingEntrySchema)
    .default([])
    .superRefine((entries, context) => {
      if (new Set(entries.map((entry) => entry.key)).size !== entries.length) {
        context.addIssue({ code: "custom", message: "Tooling keys must be unique." });
      }
    })
    .describe(
      "Additional commands documented in the project tooling guide; each entry has a key, section, command, and optional description.",
    ),
  commit: commitSettingsSchema
    .default(defaultCommitSettings)
    .describe("Conventional Commit guidance settings."),
  documentation: documentationSettingsSchema
    .optional()
    .describe("Project documentation framework, structure, and editorial settings."),
  setup: setupSettingsSchema.optional().describe("Project setup workflow completion checkpoints."),
  imports: importsSettingsSchema
    .optional()
    .describe("Additional content to copy into the project."),
  sdd: sddSettingsSchema.optional().describe("Shared SDD worktree and setup settings."),
  update: updateSettingsSchema
    .default(defaultUpdateSettings)
    .describe("Settings for spindle update."),
  models: modelsSettingsSchema
    .default(defaultModelsSettings)
    .describe("Preferred model settings for Spindle-assigned Agent profiles."),
  vscode: vsCodeSettingsSchema
    .default(defaultVsCodeSettings)
    .describe("Opt-in VS Code integration settings."),
});

export type ProjectSettings = z.output<typeof projectSettingsSchema>;

export class ProjectSettingsSchema {
  public static schemaUrl(): string {
    const metadata: unknown = JSON.parse(
      readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
    );
    if (
      typeof metadata !== "object" ||
      metadata === null ||
      !("version" in metadata) ||
      typeof metadata.version !== "string"
    ) {
      throw new Error("Package metadata must contain a version.");
    }
    return `https://unpkg.com/@use-the-fork/spindle@${metadata.version}/build/spindle.schema.json`;
  }
}
