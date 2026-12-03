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

export const documentationSettingsSchema = z
  .looseObject({
    enabled: z.boolean().default(true).describe("Enable documentation guidance Blueprints."),
    framework: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Project-wide documentation framework or tool."),
    structure: documentationStructureSchema
      .optional()
      .describe("Documentation information-architecture preset."),
    style: documentationStyleSchema.optional().describe("Editorial writing-style preset."),
    enable_mermaid: z
      .boolean()
      .optional()
      .describe("Whether documentation guidance may author Mermaid diagrams."),
    extra_guidelines: z
      .array(z.string().trim().min(1))
      .default([])
      .describe("Additional project-specific documentation guidelines."),
  })
  .superRefine((settings, context) => {
    const fields = ["framework", "structure", "style", "enable_mermaid"] as const;
    if (fields.some((field) => settings[field] !== undefined)) {
      for (const field of fields) {
        if (settings[field] === undefined) {
          context.addIssue({
            code: "custom",
            path: [field],
            message: "Required when documentation guidance is configured.",
          });
        }
      }
    }
  });

export type DocumentationSettings = z.output<typeof documentationSettingsSchema>;
