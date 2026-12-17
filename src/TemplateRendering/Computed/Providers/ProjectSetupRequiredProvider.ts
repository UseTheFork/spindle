import { ProjectSettingsService } from "@spindle/Settings/Services/ProjectSettingsService";
import { MD } from "@spindle/Support/MD";
import { ComputedVariableProvider } from "@spindle/TemplateRendering/Computed/ComputedVariableProvider";

const setupGuidance = MD.listToText([
  MD.heading("STOP: Project setup required", 1),
  "Do not proceed with, inspect, assess, or edit documentation until project setup is complete. Tell the user to use the `/spindle-project-setup` skill.",
]);

export class ProjectSetupRequiredProvider extends ComputedVariableProvider {
  public render(): string {
    const state = ProjectSettingsService.current(this.app);
    if (state.status === "absent") return setupGuidance;
    if (state.status === "invalid") {
      throw new Error(`Cannot determine project setup status: ${state.reason}`);
    }

    const setup = state.data.setup;
    if (
      setup?.conventions === true &&
      setup.tooling === true &&
      setup.glossary === true &&
      setup.constitution === true &&
      setup.documentation === true
    ) {
      return "";
    }
    return setupGuidance;
  }
}
