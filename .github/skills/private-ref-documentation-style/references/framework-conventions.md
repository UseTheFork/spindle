# Framework Conventions

Apply the entry that matches the project's configured framework. The examples illustrate possible actions; inspect the project before using them.

## Docusaurus

Inspect the documentation directory, `docusaurus.config.*`, and sidebar configuration before adding pages. Preserve the repository's Markdown or MDX conventions and update navigation when required.

For example, if the sidebar explicitly lists pages, add the new page to that list using the existing entry format.

## MkDocs

Inspect `mkdocs.yml`, the configured documentation directory, and navigation before adding pages. Preserve the existing Markdown, theme, and plugin conventions.

For example, if `mkdocs.yml` defines `nav`, add the new page to the appropriate section using the existing entries as a model.

## Markdown only

Use the repository's existing Markdown organization. Do not assume a site generator, front matter, navigation file, or plugin.

For example, add a page beside related Markdown files and link to it from the existing index if the project uses one.

## Custom framework

Use framework-agnostic Markdown guidance. Ask before relying on framework-specific syntax or features that are not established in the repository.

For example, use an ordinary Markdown link to a related page rather than assuming the tool supports a custom link component.

Do not install plugins or change framework configuration unless the user requests that work. Check whether the configured framework renders Mermaid before relying on Mermaid diagrams.
