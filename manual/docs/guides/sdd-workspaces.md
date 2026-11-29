---
sidebar_position: 4
---

# Use SDD workspaces

Spindle's SDD Agents and Skills use `spindle sdd` commands to manage feature workspaces, tickets, tasks, reviews, and delivery. You can also inspect the command groups with `spindle sdd --help`.

## Create and inspect a feature

Create a feature workspace with a lowercase slug:

```sh
spindle sdd create --slug add-search
```

Check whether work is ready and see any blockers:

```sh
spindle sdd next --feature <feature-directory>
```

Replace `<feature-directory>` with the directory created by Spindle. Add tickets and tasks with `spindle sdd ticket create` and `spindle sdd task create`. These commands have their own required options; run each command with `--help` before using it.

## Start and dispatch work

Use `spindle sdd start --feature <directory>` to create or resume a feature worktree. Use `spindle sdd dispatch --feature <directory> --task <id>` to dispatch a ready task and print its assignment command.

The `ticket`, `task`, `assignment`, and `dispatch` command groups support different parts of the work lifecycle. Use their help output to check the required identifiers and options:

```sh
spindle sdd ticket --help
spindle sdd task --help
spindle sdd assignment --help
spindle sdd dispatch --help
```

## Review and deliver work

Use `spindle sdd review` to manage ticket acceptance and feature reviews. Accepted tickets can be integrated with `spindle sdd integrate`. The `delivery`, `merge`, and `finish` commands support final feature delivery.

See `spindle sdd --help` and the help output for each command for current requirements. For behavior shared by all commands, see the [CLI reference](../reference/cli.md).
