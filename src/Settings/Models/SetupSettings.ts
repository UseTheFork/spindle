import { z } from "zod";

export const setupSettingsSchema = z.looseObject({
  conventions: z.boolean().default(false).describe("Project conventions have been reviewed."),
  tooling: z.boolean().default(false).describe("Project tooling has been registered and verified."),
  glossary: z
    .boolean()
    .default(false)
    .describe("Domain documentation is complete or not applicable."),
  constitution: z
    .boolean()
    .default(false)
    .describe("The project constitution is ratified or preserved."),
  documentation: z
    .boolean()
    .default(false)
    .describe("Documentation settings are complete or guidance is disabled."),
});

export type SetupSettings = z.output<typeof setupSettingsSchema>;
