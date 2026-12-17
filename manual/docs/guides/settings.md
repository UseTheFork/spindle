---
sidebar_position: 2
---

# Configure project settings

Project Settings control Spindle behavior for one Git repository. Spindle stores the settings in `.spindle/config.json`.

Agents and Skills use the settings commands as part of project workflows. During initial setup, use the `General` agent and `/spindle-project-setup` Skill to configure documentation settings. The command examples below are also useful when you need to inspect settings directly.

When you enable commit scopes in interactive setup, select from the suggested scopes or add your own. The scopes must fit the commit title length; setup prompts you to increase the limit if needed.

## List and read settings

List setting keys, types, descriptions, defaults, and constraints:

```sh
spindle settings list
```

Read all values or one value:

```sh
spindle settings get
spindle settings get commit.allow_body
```

## Change a setting

Use `settings set` with a setting key and a JSON value:

```sh
spindle settings set commit.allow_body true
```

Strings and arrays must be valid JSON. For example:

```sh
spindle settings set sdd.worktree_directory '"/home/user/worktrees"'
spindle settings set sdd.setup_command '["pnpm install"]'
```

Check the setting's type and constraints with `spindle settings list` before changing it. Each saved setting runs the update workflow, which overwrites selected Blueprint paths. See [Install and update Blueprints](./blueprints.md).

## VS Code integration

VS Code integration is disabled by default for new projects. Interactive `spindle init` asks whether to enable it. You can also enable it later with `spindle settings set vscode.enabled true`. Enabling it replaces Spindle-managed VS Code settings, the commit-message instruction array, and `.github/copilot/commit-message-style.md`. Review those files before enabling the setting.

For global options and output formats, see the [CLI reference](../reference/cli.md).
