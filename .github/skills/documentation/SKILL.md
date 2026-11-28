---
name: documentation
description: "Decide whether a project documentation update is needed, then make and verify the appropriate changes."
disable-model-invocation: false
user-invocable: true
metadata:
  spindle:
    version: 2.0.0
---

# Documentation

Documentation settings are not configured. Tell the user to use the `/spindle-project-setup` skill to configure project-specific documentation guidance. STOP; do not proceed until settings are configured.

## Workflow

Announce `Step <node ID> - <node label>` before acting on each node, including resumed steps and loop re-entries. After each decision, state its result and selected branch before entering the target node.

```mermaid
flowchart TD
    A[Load settings and writing reference] --> B[Inspect the change and existing documentation]
    B --> C{Documentation update needed?}
    C -- No --> F[Report outcome]
    C -- Unclear --> G[Clarify documentation scope]
    G --> C
    C -- Yes --> D[Plan documentation changes]
    D --> E[Update and verify documentation]
    E --> F
```

### A. Load settings and writing reference

Read the project documentation guidance above and load the `public-ref-documentation-style` skill. If the guidance says settings are not configured, tell the user to use the `/spindle-project-setup` skill. STOP. Do not proceed to Step B or assess or edit documentation until setup is complete. Resume only after the rendered guidance reflects the configured settings.

**Complete when:** project settings and the documentation writing reference are available, selecting B.

### B. Inspect the change and existing documentation

Identify the behavior, interface, workflow, or decision changed by the task. Inspect relevant source and configuration, existing documentation, and the project's documentation tooling. Find authoritative pages and identify the intended audience. Do not assume that a code change requires a documentation change.

**Complete when:** the change, relevant documentation, audience, and existing conventions are understood, selecting C.

### C. Documentation update needed?

Update documentation when the change affects user-facing behavior, setup, operation, troubleshooting, public interfaces, or a documented project decision. If no documentation is needed, select F and state why. If the impact, audience, or scope is unclear, select G.

**Complete when:** a documentation update is selected, selecting D; no update is needed, selecting F; or clarification is required, selecting G.

### D. Plan documentation changes

Identify the source pages to add or change. Use the configured structure preset and the reader's goal to choose content types. Follow the configured framework's existing page, navigation, and front matter conventions. Edit documentation source files, not generated site output. Ask the user before editing if the target or scope remains unclear.

Use Mermaid only when enabled. If rendering support is not configured, report that limitation instead of assuming diagrams will render. Do not install plugins or change framework configuration unless the user requests those changes.

**Complete when:** the target files and required changes are clear, selecting E.

### E. Update and verify documentation

Apply the planned changes using the configured editorial style and additional project guidelines. Use only documentation commands listed in `docs/agents/tooling.md` or verified from project configuration. Run the smallest relevant documentation check available, and check changed links and references. Report any check that could not be run.

**Complete when:** planned documentation changes are made and the relevant available checks are complete, selecting F.

### F. Report outcome

Summarize the documentation files changed or explain why no update was needed. Report verification performed, any check that could not be run, and remaining documentation gaps.

**Complete when:** the user has an accurate documentation outcome and any remaining actions are explicit.

### G. Clarify documentation scope

Ask the user to resolve the specific uncertainty about documentation impact, audience, or target. Do not edit documentation while the decision is pending.

**Complete when:** the user resolves the uncertainty, returning to C.
