---
sidebar_position: 1
---

# CLI reference

## General syntax

```text
spindle [options] [command]
```

Run `spindle --help` for the top-level command list. Run `spindle <command> --help` for command options, or `spindle <command> <subcommand> --help` for nested commands. Help and version output are available outside a Git repository.

Spindle's CLI supports its Agents and Skills. Users typically run `init` to set up a repository and `update` to refresh it; Agents and Skills commonly use the other command groups as part of their workflows.

| Command             | Purpose                                                         |
| ------------------- | --------------------------------------------------------------- |
| `spindle init`      | Install selected Blueprints and initialize project guidance.    |
| `spindle update`    | Refresh installed Blueprints and project guidance.              |
| `spindle settings`  | Inspect and change project settings as part of agent workflows. |
| `spindle tool`      | Maintain verified project commands that agents can use.         |
| `spindle implement` | Manage an implementation plan and its approval state.           |

For procedures, see [Install and update Blueprints](../guides/blueprints.md), [Configure project settings](../guides/settings.md), [Provide project commands to agents](../guides/tooling.md), [Implement work with a plan](../guides/implement-work.md), and [Use SDD workspaces](../guides/sdd-workspaces.md).

## Git workspace

The `init`, `update`, `settings`, `tool`, `implement`, and `sdd` commands require the current directory to be inside a Git working tree. Spindle uses the Git root as the project root, including when you run a command from a nested directory. It does not use the current directory when it cannot find a Git root.

## Global options

| Option            | Description                                    |
| ----------------- | ---------------------------------------------- |
| `--json`          | Write command results and diagnostics as JSON. |
| `-h`, `--help`    | Display help for a command.                    |
| `-V`, `--version` | Display the installed version.                 |

Place `--json` before the command:

```sh
spindle --json settings list
```

## JSON output

In JSON mode, a successful command writes one result envelope to stdout:

```json
{ "ok": true, "data": { "example": "command-specific result" } }
```

Diagnostics are written to stderr as JSON objects, one per line. Warnings do not change the exit status. Failures exit with a nonzero status and do not produce a success result. A failed operation can have completed side effects; read the error before retrying.

JSON mode disables interactive prompts. Provide all required input explicitly. Help and version requests remain ordinary text.
