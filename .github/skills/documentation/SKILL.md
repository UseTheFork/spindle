---
name: documentation
description: "Decide whether a project documentation update is needed, then make and verify the appropriate changes."
disable-model-invocation: false
user-invocable: true
metadata:
  spindle:
    version: 2.1.0
---

# Documentation

## Project documentation settings
- Framework: Docusaurus
- Structure: Diátaxis
- Editorial style: Google Developer Documentation Style Guide
- Mermaid diagrams: enabled
- Additional guidelines: none.

## Workflow

Before acting on each node, announce its step using the format for the current workflow:
For skill workflows: `Step <node ID> - <node label> (Skill: <skill name>)\n\n`
For agent workflows: `Step <node ID> - <node label> (Agent: <agent name>)\n\n`

Announce resumed steps and loop re-entries. After each decision, state its result and selected branch before entering the next node. Select the mode from the calling context before entering A.

```mermaid
flowchart TD
    A[Load settings and writing reference] --> H[Inspect existing documentation]
    H -- Change to inspect --> B[Inspect the change]
    H -- Documentation request only --> I[Use grill]
    B -- Explicit documentation request --> I
    B -- No explicit documentation request --> C{Documentation update needed?}
    I --> D[Plan documentation changes]
    C -- No --> F[Report outcome]
    C -- Unclear --> G[Clarify documentation scope]
    G --> C
    C -- Yes --> D
    D --> E[Update and verify documentation]
    E --> F
```

### A. Load settings and writing reference

Read the project documentation guidance above and load the `public-ref-documentation-style` skill. If the guidance says settings are not configured, tell the user to use the `/spindle-project-setup` skill. STOP. Do not proceed to Step H or inspect, assess, or edit documentation until setup is complete. Resume only after the rendered guidance reflects the configured settings.

**Complete when:** project settings and the documentation writing reference are available, selecting H.

### H. Inspect existing documentation

Inspect existing documentation and the project's documentation tooling. Find authoritative pages and identify the intended audience and existing conventions.

**Complete when:** the relevant documentation, audience, and existing conventions are understood, selecting B if there is a change to inspect, or I for an explicit documentation request without a change to inspect.

### B. Inspect the change

Identify the behavior, interface, workflow, or decision changed by the task. Inspect relevant source and configuration. For code changes, use Git to inspect relevant staged, unstaged, and untracked changes, and any relevant commit or branch diff identified by the request. Do not assume that a code change requires a documentation change.

**Complete when:** the change is understood, selecting I for an explicit documentation request or C otherwise.

### I. Use grill

Use the `grill` skill to establish a shared understanding of the explicit documentation request. Wait for the user to confirm the summary before continuing.

**Complete when:** the user confirms the shared understanding, selecting D.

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
