---
name: spindle-project-setup
description: "Use after pnpm spindle init to configure project documentation settings, document tooling, and establish domain glossaries."
disable-model-invocation: false
user-invocable: true
metadata:
  spindle:
    version: 1.7.0
---

# Setup Project

Configure documentation guidance, curate the commands agents should use, and establish project domain documentation. Project tooling varies by repository; register only commands that have been inspected and verified. The tooling registry in `.spindle/config.json` is authoritative, and Spindle regenerates `docs/agents/tooling.md` from it. These entries document commands; Spindle does not execute them.

## Prerequisite

The user must have completed `pnpm spindle init` before running this skill. This skill
does not initialize the project. If the required project guidance or tooling
registry is missing, report the prerequisite and stop.

## Workflow

Before acting on each node, announce its step using the format for the current workflow:
For skill workflows: `Step <node ID> - <node label> (Skill: <skill name>)\n\n`
For agent workflows: `Step <node ID> - <node label> (Agent: <agent name>)\n\n`

Announce resumed steps and loop re-entries. After each decision, state its result and selected branch before entering the next node. Select the mode from the calling context before entering A.

```mermaid
flowchart TD
    B[Explore the project and its conventions] --> C[Update and verify tooling]
    C --> G{Existing project?}
    G -- Yes --> H[Populate domain glossaries]
    G -- No --> J[Create or verify constitution]
    H --> J
    J --> K[Configure documentation settings]
    K --> I[Report setup outcome]
```

### B. Explore the project and its conventions

Read `docs/agents/domain.md`, the relevant glossary and ADRs, and existing project guidance. Inspect the repository's package manifests, task runner configuration, and test/build configuration to identify candidate commands. Do not treat discovery as registration: decide which commands are useful to agents and verify their names and argument forms against their configuration. Complete the inspection before reporting; cite the files and evidence reviewed instead of only announcing an intention to inspect them.

Also inspect the source to determine whether this is an existing project: it contains substantive application or library code, not merely scaffold files or manifests. Ask the user if the evidence is ambiguous.

**Complete when:** relevant project guidance and decisions are reviewed with cited paths, each candidate command selected for the guide has a verified invocation and a clear documentation section, and the existing-project classification is established, selecting C.

### C. Update and verify tooling

Load and follow the `spindle-tooling-update` skill. Supply the verified candidate commands and relevant configuration paths found in B as explicit context, and request a full registry comparison for initial setup. That skill owns the proposal, explicit approval, revision loop, `pnpm spindle tool` registry mutations, and generated-guide verification; do not duplicate or bypass its approval gate.

**Complete when:** the delegated workflow has returned with the registry and guide verified, selecting G. If approval is pending, wait; if it reports failures or discrepancies, report the blocker and stop rather than claiming setup is complete.

### G. Existing project?

Use the classification established in B. Only an existing project with substantive application or library code proceeds to domain modeling. A new project containing only scaffold files or manifests skips it; do not create empty glossary files or invent a domain model.

**Complete when:** an existing project selects H or a new project selects J.

### H. Populate domain glossaries

Load and follow the `public-ref-domain-modeling` skill. Use the existing code and user input to establish domain terms and context boundaries. Resolve ambiguities and conflicts with the user rather than treating implementation names as authoritative terminology. Preserve existing definitions unless a change is agreed, and capture resolved terms as they become clear.

For a single context, populate or refine the root `GLOSSARY.md`. For multiple contexts, populate or refine the context glossaries and `GLOSSARY-MAP.md`, including links to the glossaries and the relationships between contexts. Do not create a root `GLOSSARY.md` in a multi-context repository. Create the map only when multiple contexts are established. Keep glossaries free of implementation details and create files only when there are resolved terms to record.

**Complete when:** resolved domain terms are recorded in the appropriate glossaries, multiple established contexts are mapped with valid links, and any unresolved questions are explicitly identified, selecting J.

### J. Create or verify constitution

Load and follow the `spindle-constitution` skill for every project. Supply the relevant project instructions, domain guidance, and architectural decisions reviewed in B and H. Complete an unratified scaffold or preserve an existing ratified constitution. Do not copy its principles into this workflow or bypass its approval and synchronization rules.

**Complete when:** the constitution skill reports the file ratified or preserved, and any unresolved conflict or follow-up is explicit, selecting K.

### K. Configure documentation settings

Inspect the existing documentation files and framework configuration found in B. Recommend settings that preserve established project conventions where possible, then ask the user to choose or confirm each setting. If no documentation framework or conventions exist, base the recommendation on the project's purpose and audience, and explain the choice. Show the description beside every preset:

- **Framework** — one project-wide choice:
  - `docusaurus`: Docusaurus documentation site.
  - `mkdocs`: MkDocs documentation site.
  - `markdown`: Markdown files without a documentation-site framework.
  - `Other`: ask for the framework or tool name and store that text as the framework value.
- **Structure**:
  - `diataxis`: organize content as tutorials, how-to guides, reference, and explanation.
  - `red-hat-modular`: organize topics as concepts, procedures, references, and assemblies.
  - `topic-based-guides`: group content by subject or feature; a guide can combine explanation, procedures, and reference material.
  - `dita`: create modular, typed topics such as concepts, tasks, and references.
  - `information-mapping`: organize concise, labeled blocks by information type.
  - `every-page-is-page-one`: make pages self-contained for readers who arrive through search.
  - `minimalist`: prioritize user tasks, immediate action, and recovery from errors.
  - `none`: do not impose a structure preset; preserve the project's existing organization.
- **Editorial style**:
  - `google`: clear, concise, reader-focused technical writing.
  - `microsoft`: approachable, conversational language and consistent terminology.
  - `gitlab`: concise, direct technical prose that avoids filler and anthropomorphism.
  - `red-hat`: precise, translation-friendly enterprise technical writing.
  - `kubernetes`: precise cloud-native terminology and conventions for code, paths, and API names.
  - `apple`: polished, user-focused technical and interface language.
  - `mailchimp`: plainspoken product language with tone adapted to the reader's situation.
- **Mermaid diagrams** — ask whether documentation guidance may author Mermaid diagrams. If enabled, inspect the framework configuration and warn if rendering support is not configured. Do not install plugins or change framework configuration.
- **Additional guidelines** — ask whether the user has project-specific documentation rules. Collect each rule as a separate string; an empty list is valid.

If documentation settings already exist, show them and recommend preserving them unless the user wants to change them. Before saving, summarize the complete `documentation` object and ask the user to approve it. Check `update.auto_commit` with `pnpm spindle settings get update.auto_commit` and explain that `spindle settings set` re-renders all Blueprints and may create a commit when auto-commit is enabled. After approval, serialize the complete `documentation` object as valid JSON and pass it as one argument to `pnpm spindle settings set documentation`. Do not set individual fields in separate commands.

For `Other`, use framework-agnostic Markdown guidance and ask before relying on framework-specific syntax or features. After saving, run `pnpm spindle settings get documentation` and verify that the generated documentation skills contain the configured guidance.

**Complete when:** the user-approved documentation settings are saved as one Project Settings group, the rendered guidance reflects those settings, and any unsupported rendering capability is reported, selecting I.

### I. Report setup outcome

Summarize tooling changes applied or declined, documentation settings applied or left unconfigured, guide verification, domain documentation populated or skipped with the reason, and the constitution created or preserved. Identify unresolved questions or blockers without claiming they are complete.

**Complete when:** the user has an accurate setup outcome and any remaining actions.
