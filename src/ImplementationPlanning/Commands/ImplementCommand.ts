import { Command } from "@spindle/Commands/Command";
import { CommandOptions } from "@spindle/Commands/CommandOptions";
import type { Application } from "@spindle/Foundation/Application";
import { ConsoleOutputService } from "@spindle/Foundation/ConsoleOutputService";
import { ImplementationPlanService } from "@spindle/ImplementationPlanning/Services/ImplementationPlanService";
import type { Command as CommanderCommand } from "commander";

export class ImplementCommand extends Command {
  public static register(program: CommanderCommand, createApp: () => Promise<Application>): void {
    const group = program
      .command("implement")
      .description("Manage an implementation plan on the current branch.");
    group
      .command("create")
      .description("Create a draft plan on its implementation branch.")
      .requiredOption("--slug <slug>", "Plan slug", CommandOptions.once("--slug"))
      .requiredOption("--summary <summary>", "Plan summary", CommandOptions.once("--summary"))
      .allowExcessArguments(false)
      .action(async ({ slug, summary }: { slug: string; summary: string }) => {
        const app = await createApp();
        const plan = await (await app.make(ImplementationPlanService)).create(slug, summary);
        (await app.make(ConsoleOutputService)).result({
          level: "success",
          human: `Created draft plan ${plan.slug}.`,
          data: plan,
        });
      });

    group
      .command("next")
      .description("Show the current plan step and next action.")
      .allowExcessArguments(false)
      .action(async () => {
        const app = await createApp();
        const data = await (await app.make(ImplementationPlanService)).next();
        const human = [`Plan: ${data.plan.slug}`, `Phase: ${data.phase}`];
        if (data.step)
          human.push(
            `Step ${data.step.number}: ${data.step.description}`,
            `Outcome: ${data.step.outcome}`,
          );
        human.push(data.action);
        (await app.make(ConsoleOutputService)).result({ level: "info", human, data });
      });

    const step = group.command("step").description("Add or update broad plan steps.");
    step
      .command("add")
      .requiredOption(
        "--description <description>",
        "Step description",
        CommandOptions.once("--description"),
      )
      .requiredOption("--outcome <outcome>", "Expected outcome", CommandOptions.once("--outcome"))
      .allowExcessArguments(false)
      .action(async ({ description, outcome }: { description: string; outcome: string }) => {
        const app = await createApp();
        const data = await (
          await app.make(ImplementationPlanService)
        ).addStep(description, outcome);
        (await app.make(ConsoleOutputService)).result({
          level: "success",
          human: "Added plan step.",
          data,
        });
      });
    step
      .command("update")
      .requiredOption("--number <number>", "Step number", CommandOptions.once("--number"))
      .requiredOption(
        "--description <description>",
        "Step description",
        CommandOptions.once("--description"),
      )
      .requiredOption("--outcome <outcome>", "Expected outcome", CommandOptions.once("--outcome"))
      .allowExcessArguments(false)
      .action(
        async ({
          number,
          description,
          outcome,
        }: {
          number: string;
          description: string;
          outcome: string;
        }) => {
          const app = await createApp();
          const data = await (
            await app.make(ImplementationPlanService)
          ).updateStep(Number(number), description, outcome);
          (await app.make(ConsoleOutputService)).result({
            level: "success",
            human: "Updated plan step.",
            data,
          });
        },
      );

    const actions = [
      ["approve", "Record user approval of the draft or revised plan.", "approve"],
      ["done", "Mark the current step ready for user review.", "stepDone"],
      ["resume", "Resume a step after user feedback.", "resume"],
      ["continue", "Record user approval to commit completed work.", "continue"],
      ["advance", "Advance after the completed step commit.", "advance"],
      ["documentation-done", "Record completion of the documentation stage.", "documentationDone"],
      ["domain-done", "Record completion of the domain modeling stage.", "domainDone"],
    ] as const;
    for (const [name, description, method] of actions) {
      group
        .command(name)
        .description(description)
        .allowExcessArguments(false)
        .action(async () => {
          const app = await createApp();
          const data = await (await app.make(ImplementationPlanService))[method]();
          (await app.make(ConsoleOutputService)).result({
            level: "success",
            human: `Recorded ${name}.`,
            data,
          });
        });
    }
  }
}
