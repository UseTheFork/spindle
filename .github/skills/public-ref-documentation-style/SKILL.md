---
name: public-ref-documentation-style
description: "Apply the project's selected documentation framework, structure, and editorial style when writing or reviewing documentation."
disable-model-invocation: false
user-invocable: false
metadata:
  spindle:
    version: 1.0.0
---

# Documentation Writing Reference

Documentation settings are not configured. Tell the user to use the `/spindle-project-setup` skill to configure project-specific documentation guidance. STOP; do not proceed until settings are configured.

If the guidance above says settings are not configured, tell the user to use the `/spindle-project-setup` skill before applying project-specific conventions.

## Framework conventions

- **Docusaurus**: inspect the documentation directory, `docusaurus.config.*`, and sidebar configuration before adding pages. Preserve the repository's Markdown or MDX conventions and update navigation when required.
- **MkDocs**: inspect `mkdocs.yml`, the configured documentation directory, and navigation before adding pages. Preserve the existing Markdown, theme, and plugin conventions.
- **Markdown only**: use the repository's existing Markdown organization. Do not assume a site generator, front matter, navigation file, or plugin.
- **Custom framework**: use framework-agnostic Markdown guidance. Ask before relying on framework-specific syntax or features that are not established in the repository.

Do not install plugins or change framework configuration unless the user requests that work. Check whether the configured framework renders Mermaid before relying on Mermaid diagrams.

## Documentation structure presets

Apply the selected structure from the project settings:

- **Diátaxis**: distinguish tutorials, how-to guides, reference, and explanation by the reader's goal.
- **Red Hat Modular Documentation**: organize reusable topics as concepts, procedures, references, and assemblies.
- **Topic-based guides**: group pages around a subject or feature. Keep related explanation, procedures, and reference material together when that fits the project.
- **DITA**: use modular topics with clear concept, task, and reference purposes. Do not assume the project uses DITA XML.
- **Information Mapping**: keep information in concise, labeled blocks grouped by information type.
- **Every Page Is Page One**: make each page self-contained, establish its scope, and support readers who arrive from search.
- **Minimalist documentation**: prioritize task completion, reduce passive exposition, and explain error recovery.
- **No structure preset**: preserve the established organization and follow the project's navigation patterns.

## Editorial style presets

Apply the selected editorial guide as the prose baseline. Project-specific additional guidelines are included in the settings above.

- **Google Developer Documentation Style Guide**: use clear, concise, reader-focused technical writing and consistent terminology. See the [Google style guide](https://developers.google.com/style).
- **Microsoft Writing Style Guide**: use approachable, conversational language and consistent terminology. See the [Microsoft style guide](https://learn.microsoft.com/en-us/style-guide/).
- **GitLab Documentation Style Guide**: write concise, direct prose from the user's perspective; avoid filler, anthropomorphism, and self-referential introductions. See the [GitLab style guide](https://docs.gitlab.com/development/documentation/styleguide/).
- **Red Hat Supplementary Style Guide**: use precise terminology, consistent conventions, and translation-friendly technical prose. See the [Red Hat style guide](https://redhat-documentation.github.io/supplementary-style-guide/).
- **Kubernetes Documentation Style Guide**: use precise cloud-native terms and consistent formatting for API names, code, paths, and placeholders. See the [Kubernetes style guide](https://kubernetes.io/docs/contribute/style/style-guide/).
- **Apple Style Guide**: use polished, user-focused language and consistent terminology, capitalization, and inclusive writing. See the [Apple style guide](https://support.apple.com/guide/applestyleguide/welcome/web).
- **Mailchimp Content Style Guide**: use plainspoken, approachable language and adapt tone to the reader's situation. See the [Mailchimp style guide](https://styleguide.mailchimp.com/).

Use the configured editorial style as the general reference. Include the project's additional guidelines without adding a separate conflict-resolution procedure.
