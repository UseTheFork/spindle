---
name: documentation-update-workflow
description: "Decide whether a project documentation update is needed, then make and verify the appropriate changes."
disable-model-invocation: false
user-invocable: true
metadata:
  spindle:
    version: 1.0.0
---

# Documentation Update Workflow

{{ computed.documentation_guidance }}

If the guidance above says settings are not configured, pause before editing and ask the user to run the `spindle-project-setup` skill. Resume after the generated guidance reflects the configured settings.

Load the `public-ref-documentation-style` skill before editing project documentation.

## Decide whether documentation should change

1. Identify the behavior, interface, workflow, or decision changed by the task.
2. Inspect the existing documentation and relevant source or configuration. Find the authoritative pages and follow their current organization.
3. Decide whether the change affects user-facing behavior, setup, operation, troubleshooting, public interfaces, or a documented project decision.
4. If no documentation change is needed, explain why and stop. If the documentation impact or audience is unclear, ask the user before editing.

## Make the update

1. Select the appropriate content type using the configured structure preset and the reader's goal.
2. Edit the documentation source files, not generated site output.
3. Follow the configured framework's existing page, navigation, and front matter conventions. Update navigation when required by the framework.
4. Follow the configured editorial style and include the configured additional guidelines.
5. Use Mermaid only when enabled. If rendering support is not configured, report that limitation instead of assuming diagrams will render.
6. Do not install plugins or change framework configuration unless the user requests those changes.

## Verify and report

Use only documentation commands listed in `docs/agents/tooling.md` or verified from the project's configuration. Run the smallest relevant documentation check when available. Check changed links and references, and report any check that could not be run.

Summarize the documentation files changed, the reason for each change, verification performed, and any remaining documentation gaps.
