---
sidebar_position: 5
---

# Implement work with a plan

Invoke `/implement` in the conversation that contains your requirements. The
current agent prepares a plan from the relevant discussion, asks about missing
requirements, and works in the current checkout. It can delegate supporting
work when its instructions permit.

Start from a clean Git working tree. The agent creates an
`implement/<slug>` branch, writes the draft under `.spindle/implement/`, and
commits the draft on that branch. Review and approve the ordered, broad steps
before implementation starts. The plan path must not be ignored by Git.

After each step, the agent reports the result and asks whether to continue.
Request corrections if needed. When you approve, the agent records your
approval and commits the step before starting the next one. Plan additions and
updates also require your approval before work continues.
After each step commit, the working tree must be clean before the agent can
advance.

The agent runs appropriate checks but does not store verification summaries in
the plan. Failed checks block completion unless you explicitly accept a failure
identified as pre-existing.

After the last step, the agent runs the documentation skill when documentation
is enabled, then runs the domain modeling skill. Review the remaining changes
before the final commit. The completed branch stays checked out; the workflow
does not merge or delete it.

## Resume or leave a plan

Run `/implement` again on the plan branch to resume. You can inspect the next
action directly:

```sh
spindle implement next
```

The plan records approval and commit phases so a session interrupted before a
commit resumes at that commit. To leave a plan, switch back to another branch
only when the working tree is clean. If it is dirty, decide how to preserve the
changes first. You can return to the plan branch later.

Run `spindle implement --help` and `spindle implement step --help` for the
state-management commands. The CLI does not create branches, run checks, or
make commits.

If plan storage is locked after an interrupted command, first ensure no
implementation command is running. Then inspect and remove the reported
`.lock` file before retrying. Inspect any remaining temporary files before
removing them.
