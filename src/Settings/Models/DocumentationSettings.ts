import { z } from "zod";

export const documentationStructureSchema = z.enum([
  "diataxis",
  "red-hat-modular",
  "topic-based-guides",
  "dita",
  "information-mapping",
  "every-page-is-page-one",
  "minimalist",
  "none",
]);

export const documentationStyleSchema = z.enum([
  "google",
  "microsoft",
  "gitlab",
  "red-hat",
  "kubernetes",
  "apple",
  "mailchimp",
]);

export const documentationSettingsSchema = z.looseObject({
  framework: z.string().trim().min(1).describe("Project-wide documentation framework or tool."),
  structure: documentationStructureSchema.describe(
    "Documentation information-architecture preset.",
  ),
  style: documentationStyleSchema.describe("Editorial writing-style preset."),
  enable_mermaid: z
    .boolean()
    .describe("Whether documentation guidance may author Mermaid diagrams."),
  extra_guidelines: z
    .array(z.string().trim().min(1))
    .default([])
    .describe("Additional project-specific documentation guidelines."),
});

export type DocumentationSettings = z.output<typeof documentationSettingsSchema>;
