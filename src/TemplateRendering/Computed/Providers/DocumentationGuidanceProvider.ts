import type { DocumentationSettings } from "@spindle/Settings/Models/DocumentationSettings";
import { ProjectSettingsService } from "@spindle/Settings/Services/ProjectSettingsService";
import { MD } from "@spindle/Support/MD";
import { ComputedVariableProvider } from "@spindle/TemplateRendering/Computed/ComputedVariableProvider";

const frameworkLabels: Record<string, string> = {
  docusaurus: "Docusaurus",
  markdown: "Markdown only",
  mkdocs: "MkDocs",
};

const structureLabels: Record<NonNullable<DocumentationSettings["structure"]>, string> = {
  diataxis: "Diátaxis",
  "red-hat-modular": "Red Hat Modular Documentation",
  "topic-based-guides": "Topic-based guides",
  dita: "DITA",
  "information-mapping": "Information Mapping",
  "every-page-is-page-one": "Every Page Is Page One",
  minimalist: "Minimalist documentation",
  none: "No structure preset",
};

const styleLabels: Record<NonNullable<DocumentationSettings["style"]>, string> = {
  google: "Google Developer Documentation Style Guide",
  microsoft: "Microsoft Writing Style Guide",
  gitlab: "GitLab Documentation Style Guide",
  "red-hat": "Red Hat Supplementary Style Guide",
  kubernetes: "Kubernetes Documentation Style Guide",
  apple: "Apple Style Guide",
  mailchimp: "Mailchimp Content Style Guide",
};

const missingDocumentationSettings = "Documentation settings are not configured.";

export class DocumentationGuidanceProvider extends ComputedVariableProvider {
  public render(): string {
    const state = ProjectSettingsService.current(this.app);
    if (state.status === "absent") return missingDocumentationSettings;
    if (state.status === "invalid") {
      throw new Error(
        `Cannot render documentation guidance from invalid Project Settings: ${state.reason}`,
      );
    }

    const settings = state.data.documentation;
    if (settings?.enabled === false) return "Documentation guidance is disabled.";
    if (
      settings?.framework === undefined ||
      settings.structure === undefined ||
      settings.style === undefined ||
      settings.enable_mermaid === undefined
    )
      return missingDocumentationSettings;

    const framework = frameworkLabels[settings.framework] ?? settings.framework;
    const guidelines =
      settings.extra_guidelines.length === 0
        ? MD.bullet("Additional guidelines: none.")
        : MD.listToText([
            MD.bullet("Additional guidelines:"),
            ...settings.extra_guidelines.map((guideline) => MD.bullet(guideline, 2)),
          ]);

    return MD.listToText([
      MD.heading("Project documentation settings"),
      MD.bullet(`Framework: ${framework}`),
      MD.bullet(`Structure: ${structureLabels[settings.structure]}`),
      MD.bullet(`Editorial style: ${styleLabels[settings.style]}`),
      MD.bullet(`Mermaid diagrams: ${settings.enable_mermaid ? "enabled" : "disabled"}`),
      guidelines,
    ]);
  }
}
