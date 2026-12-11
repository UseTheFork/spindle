import { z } from "zod";

const text = z.string().trim().min(1);

export const implementationPlanSchema = z.object({
  version: z.literal(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  branch: text,
  summary: text,
  steps: z.array(
    z.object({
      description: text,
      outcome: text,
    }),
  ),
  index: z.number().int().nonnegative(),
  phase: z.enum([
    "draft",
    "revision",
    "implement",
    "review",
    "commit",
    "documentation",
    "domain",
    "final-review",
    "final-commit",
  ]),
  commitBase: z
    .string()
    .regex(/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/)
    .optional(),
});

export type ImplementationPlan = z.output<typeof implementationPlanSchema>;
