---
sidebar_position: 1
---

# How Spindle works

Spindle prepares a repository so GitHub Copilot can use project-specific Agents, Skills, and Instructions. The CLI supports setup and agent workflows; the generated content is the main way Spindle helps during development.

## What Copilot uses

- **Agents** are specialized assistants for tasks such as project setup, codebase exploration, implementation, and review.
- **Skills** give agents reusable workflows and reference knowledge.
- **Instructions** provide guidance automatically when work matches their scope.

Spindle selects Blueprints for the repository's configured Stacks and installs them under `.github/agents`, `.github/skills`, and `.github/instructions`. The selected content is tailored to the project's stack and conventions.

## Set up a repository

Run `spindle init` and answer the prompts to select the repository's Stacks. After initialization, use the `General` agent and `/spindle-project-setup` Skill to configure project guidance, document verified tooling commands, and establish domain documentation.

The setup workflow uses Spindle's CLI to inspect and maintain project settings and tooling. For tooling changes, the `spindle-project-setup` Skill hands off to `/spindle-tooling-update`, which presents proposed changes for approval before applying them.

Run `spindle update` when you want to refresh the selected Blueprints and project guidance. For details, see [Install and update Blueprints](../guides/blueprints.md).

## Support agent workflows

Most CLI commands support work performed by Agents and Skills. For example, the tooling commands maintain the list of verified project commands that agents can use; the SDD commands support feature, ticket, and task workflows. Spindle records project tooling commands for agents but does not execute them itself.

For command procedures, see [Provide project commands to agents](../guides/tooling.md) and [Use SDD workspaces](../guides/sdd-workspaces.md). For command syntax, see the [CLI reference](../reference/cli.md).
