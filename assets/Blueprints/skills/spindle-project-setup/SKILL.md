---
name: spindle-project-setup
description: "Use after {{ computed.spindle_package_manager }} spindle init to configure project documentation settings, document tooling, and establish domain glossaries."
disable-model-invocation: false
user-invocable: true
metadata:
  spindle:
    version: 1.7.0
---

# Setup Project

Configure documentation guidance, curate the commands agents should use, and establish project domain documentation. Project tooling varies by repository; register only commands that have been inspected and verified. The tooling registry in `.spindle/config.json` is authoritative, and Spindle regenerates `docs/agents/tooling.md` from it. These entries document commands; Spindle does not execute them.

## Prerequisite

The user must have completed `{{ computed.spindle_package_manager }} spindle init` before running this skill. This skill
does not initialize the project. If the required project guidance or tooling
registry is missing, report the prerequisite and stop.

## Workflow

{{ computed.workflow_step_guidance }}

```mermaid
flowchart TD
    B[Explore the project and its conventions] --> C[Update and verify tooling]
    C --> G{Existing project?}
    G -- Yes --> H[Populate domain glossaries]
    G -- No --> J[Create or verify constitution]
    H --> J
    J --> K[Configure documentation settings]
    K --> L[Update Spindle Blueprints]
    L --> I[Report setup outcome]
```

### B. Explore the project and its conventions

Read `docs/agents/domain.md`, the relevant glossary and ADRs, and existing project guidance. Inspect the repository's package manifests, task runner configuration, and test/build configuration to identify candidate commands. Do not treat discovery as registration: decide which commands are useful to agents and verify their names and argument forms against their configuration. Complete the inspection before reporting; cite the files and evidence reviewed instead of only announcing an intention to inspect them.

Also inspect the source to determine whether this is an existing project: it contains substantive application or library code, not merely scaffold files or manifests. Ask the user if the evidence is ambiguous.

**Complete when:** relevant project guidance and decisions are reviewed with cited paths, each candidate command selected for the guide has a verified invocation and a clear documentation section, and the existing-project classification is established, selecting C.

Record this requirement before continuing: `{{ computed.spindle_package_manager }} spindle settings set setup.conventions true`.

### C. Update and verify tooling

Load and follow the `spindle-tooling-update` skill. Supply the verified candidate commands and relevant configuration paths found in B as explicit context, and request a full registry comparison for initial setup. That skill owns the proposal, explicit approval, revision loop, `{{ computed.spindle_package_manager }} spindle tool` registry mutations, and generated-guide verification; do not duplicate or bypass its approval gate.

**Complete when:** the delegated workflow has returned with the registry and guide verified, selecting G. If approval is pending, wait; if it reports failures or discrepancies, report the blocker and stop rather than claiming setup is complete.

Record this requirement before continuing: `{{ computed.spindle_package_manager }} spindle settings set setup.tooling true`.

### G. Existing project?

Use the classification established in B. Only an existing project with substantive application or library code proceeds to domain modeling. A new project containing only scaffold files or manifests skips it; do not create empty glossary files or invent a domain model.

**Complete when:** an existing project selects H or a new project selects J.

For a new project, record the glossary requirement as not applicable before continuing: `{{ computed.spindle_package_manager }} spindle settings set setup.glossary true`.

### H. Populate domain glossaries

Load and follow the `public-ref-domain-modeling` skill. Use the existing code and user input to establish domain terms and context boundaries. Resolve ambiguities and conflicts with the user rather than treating implementation names as authoritative terminology. Preserve existing definitions unless a change is agreed, and capture resolved terms as they become clear.

For a single context, populate or refine the root `GLOSSARY.md`. For multiple contexts, populate or refine the context glossaries and `GLOSSARY-MAP.md`, including links to the glossaries and the relationships between contexts. Do not create a root `GLOSSARY.md` in a multi-context repository. Create the map only when multiple contexts are established. Keep glossaries free of implementation details and create files only when there are resolved terms to record.

**Complete when:** resolved domain terms are recorded in the appropriate glossaries, multiple established contexts are mapped with valid links, and any unresolved questions are explicitly identified, selecting J.

Record this requirement before continuing: `{{ computed.spindle_package_manager }} spindle settings set setup.glossary true`.

### J. Create or verify constitution

Load and follow the `spindle-constitution` skill for every project. Supply the relevant project instructions, domain guidance, and architectural decisions reviewed in B and H. Complete an unratified scaffold or preserve an existing ratified constitution. Do not copy its principles into this workflow or bypass its approval and synchronization rules.

**Complete when:** the constitution skill reports the file ratified or preserved, and any unresolved conflict or follow-up is explicit, selecting K.

Record this requirement before continuing: `{{ computed.spindle_package_manager }} spindle settings set setup.constitution true`.

### K. Configure documentation settings

{% if computed.documentation_enabled == "false" %}
Documentation guidance is disabled. Skip this section and select L.
{% else %}
Load and follow the `private-ref-documentation-style` skill and its documentation setup reference. Supply the existing documentation files and framework configuration found in B.

**Complete when:** the user-approved documentation settings are saved as one Project Settings group, the rendered guidance reflects those settings, and any unsupported rendering capability is reported, selecting L.
{% endif %}

When this section is completed or is skipped because guidance is disabled, record `{{ computed.spindle_package_manager }} spindle settings set setup.documentation true`.

### L. Update Spindle Blueprints

Run `{{ computed.spindle_package_manager }} spindle update` to refresh the project's Blueprints. This may create a commit when `update.auto_commit` is enabled.

**Complete when:** the update succeeds, selecting I.

### I. Report setup outcome

Summarize tooling changes applied or declined, documentation settings applied or left unconfigured, guide verification, domain documentation populated or skipped with the reason, the constitution created or preserved, and the Spindle update outcome. Identify unresolved questions or blockers without claiming they are complete.

**Complete when:** the user has an accurate setup outcome and any remaining actions.
