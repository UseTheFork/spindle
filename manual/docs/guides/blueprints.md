---
sidebar_position: 1
---

# Install and update Blueprints

Spindle creates and manages repository-specific GitHub Copilot Agents, Instructions, and Skills. It calls each reusable definition a Blueprint. The selected stacks determine which stack-specific Blueprints Spindle installs in the repository's `.github` directory.

## Initialize Blueprints

Run `spindle init` in a Git repository and follow the prompts to select stacks and resolve any Blueprint conflicts.
Interactive init also asks whether Spindle should manage VS Code integration. For a new project, the default is No. Enabling it replaces managed VS Code settings, the commit-message instruction array, and `.github/copilot/commit-message-style.md`. Non-interactive init preserves an existing choice or defaults to disabled.

```sh
spindle init
```

If stacks are already configured, `spindle init` makes no changes. To change the selected stacks later, update the `stacks` Project Setting. See [Configure project settings](./settings.md).

## Refresh an installation

Run this command from the project repository to apply the configured stacks and refresh project guidance:

```sh
spindle update
```

`update` reads the configured stacks from `.spindle/config.json`. It installs missing selected Blueprints, removes obsolete Spindle-managed Blueprints, and refreshes project guidance.

By default, `spindle update` does not commit its changes. To enable automatic commits, set `update.auto_commit` to `true`. Set `update.commit_message` to choose the commit message; the default is `chore: update spindle`. See [Configure project settings](./settings.md).

For general command behavior, see the [CLI reference](../reference/cli.md).
