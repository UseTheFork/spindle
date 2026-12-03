import { ProjectSettingsService } from "@spindle/Settings/Services/ProjectSettingsService";
import { ComputedVariableProvider } from "@spindle/TemplateRendering/Computed/ComputedVariableProvider";

export class DocumentationEnabledProvider extends ComputedVariableProvider {
  public render(): string {
    const state = ProjectSettingsService.current(this.app);
    if (state.status === "invalid") {
      throw new Error(`Cannot determine documentation setting: ${state.reason}`);
    }
    return String(state.status !== "valid" || state.data.documentation?.enabled !== false);
  }
}
