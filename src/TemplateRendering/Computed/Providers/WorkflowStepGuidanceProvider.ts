import { MD } from "@spindle/Support/MD";
import { ComputedVariableProvider } from "@spindle/TemplateRendering/Computed/ComputedVariableProvider";

export class WorkflowStepGuidanceProvider extends ComputedVariableProvider {
  public render(): string {
    return MD.listToText([
      "Before acting on each node, announce its step using the format for the current workflow:",
      MD.bullet(
        "For skill workflows: `**Step <node ID> - <node label> (Skill: <skill name>)**\\n\\n`",
      ),
      MD.bullet(
        "For agent workflows: `**Step <node ID> - <node label> (Agent: <agent name>)**\\n\\n`",
      ),
      "",
      "Announce resumed steps and loop re-entries. After each decision, state its result and selected branch before entering the next node. Select the mode from the calling context before entering A.",
    ]);
  }
}
