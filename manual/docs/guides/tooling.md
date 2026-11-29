---
sidebar_position: 3
---

# Provide project commands to agents

Agents need verified project commands for tasks such as testing, building, and formatting. Spindle's tooling registry records those commands and generates `docs/agents/tooling.md`, a guide that project agents can consult.

## Add tooling during project setup

After `spindle init`, open the `General` agent and invoke `/spindle-project-setup`. The Skill inspects the repository's manifests and task-runner configuration, identifies useful commands, and asks you to approve its proposed tooling changes before it applies them.

As part of this workflow, `spindle-project-setup` uses `/spindle-tooling-update` to compare proposed commands with the existing registry. The tooling Skill applies only approved changes and verifies the generated guide.

## Update tooling later

To review or change registered commands later, use the `General` agent and invoke `/spindle-tooling-update`. You can give the Skill a specific change to investigate or ask it to compare the complete registry with the project's configuration. It proposes changes and waits for your approval before updating the registry.

## How agents use the tooling guide

The registry in `.spindle/config.json` is authoritative. Spindle generates `docs/agents/tooling.md` from that registry, including built-in Spindle commands and verified project commands.

The guide tells agents which project commands are available and how to use them. Spindle records the commands; it does not run them. Add only commands that have been checked against the repository's configuration.

For the role of the CLI in agent workflows, see [How Spindle works](../explanation/how-spindle-works.md).
