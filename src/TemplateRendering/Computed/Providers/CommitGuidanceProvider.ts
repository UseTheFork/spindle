import { defaultCommitSettings } from "@spindle/Settings/Models/CommitSettings";
import { ProjectSettingsService } from "@spindle/Settings/Services/ProjectSettingsService";
import { MD } from "@spindle/Support/MD";
import { ComputedVariableProvider } from "@spindle/TemplateRendering/Computed/ComputedVariableProvider";

export class CommitGuidanceProvider extends ComputedVariableProvider {
  public render(): string {
    const state = ProjectSettingsService.current(this.app);
    if (state.status === "invalid") throw new Error(state.reason, { cause: state.error });
    const settings = state.status === "valid" ? state.data.commit : defaultCommitSettings;
    const scope = settings.scopes_enabled ? `(${settings.allowed_scopes[0]})` : "";
    const example = (type: string, description: string) => {
      const title = `${type}${scope}: ${description}`;
      return title.length <= settings.title_max_length ? title : `${type}${scope}: x`;
    };
    return MD.listToText([
      `The complete first line must be at most ${settings.title_max_length} characters.`,
      settings.allow_body
        ? "A body is optional. Separate it from the title with a blank line."
        : "Use the title only; do not include a body or footer.",
      settings.scopes_enabled
        ? `A scope is mandatory. Allowed scopes: ${settings.allowed_scopes.join(", ")}. If none fits, ask the user to select or add one.`
        : "Do not include a scope.",
      settings.allow_breaking_changes
        ? `Mark every breaking change with ! before the colon.${settings.allow_body ? " A BREAKING CHANGE: footer may provide details." : ""}`
        : "Breaking-change notation is disabled. If the change is breaking, tell the user rather than produce a misleading message.",
      "",
      "Examples:",
      MD.bullet(example("feat", "add login"), 0),
      MD.bullet(example("fix", "handle missing token"), 0),
    ]);
  }
}
