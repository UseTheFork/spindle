import { MD } from "@spindle/Support/MD";
import { ComputedVariableProvider } from "@spindle/TemplateRendering/Computed/ComputedVariableProvider";

export class ProjectGuidanceProvider extends ComputedVariableProvider {
  public render(): string {
    return MD.listToText([
      MD.heading("Project Guidance"),
      "",
      MD.bullet(
        "Before starting your assignment, read and follow `docs/agents/constitution.md` and `docs/agents/tooling.md`.",
        0,
      ),
    ]);
  }
}
