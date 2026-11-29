---
sidebar_position: 1
---

# Get started with Spindle

This tutorial installs Spindle, initializes GitHub Copilot guidance in a Git repository, and completes project setup.

## Requirements

- Node.js 24.2.0 or later.
- Git.
- A Git repository where you want to use Spindle.
- GitHub Copilot with support for custom agents and skills.

## Install Spindle

Install the CLI globally:

```sh
npm install --global @use-the-fork/spindle
```

Check that the command is available:

```sh
spindle --version
```

## Initialize a project

Change to the project repository. Spindle finds the Git root, so you can run the command from the root or a nested directory.

Run `spindle init` without stack options to start interactive setup:

```sh
spindle init
```

Select the stack or stacks that match the repository when prompted. Spindle installs matching Agents, Skills, and Instructions, then initializes project guidance and tooling documentation at the Git root. Available stacks are `php-laravel`, `python`, and `typescript`.

If no stack matches the repository, choose **None / skip** when prompted. If Spindle has already configured stacks for the repository, `init` exits without changing files. To refresh the current installation, use [`spindle update`](../guides/blueprints.md). To change the selected stacks, see [Install and update Blueprints](../guides/blueprints.md).

## Complete project setup

After initialization, open the repository in GitHub Copilot Chat, select the `General` agent, and invoke the `/spindle-project-setup` skill. Follow the skill to configure documentation settings, project tooling, domain glossaries, and the project constitution.

For command help, workspace requirements, and JSON output, see the [CLI reference](../reference/cli.md).
