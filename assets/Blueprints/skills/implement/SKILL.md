---
name: implement
description: "Plan and implement work on a branch using the current agent."
disable-model-invocation: true
user-invocable: true
metadata:
  spindle:
    version: 1.0.1
---

{{ computed.project_setup_required }}

# Implement

Run this workflow with the current agent. Delegate supporting work only when
the current instructions permit it. Do not require the SDD orchestrator.

Run `{{ computed.spindle_package_manager }} spindle implement next` in the current checkout. If it reports that the
current branch has no implementation plan, load the `private-plan-implementation`
skill. Treat every other error as a blocker; do not create a replacement plan.
When a plan exists, follow the action reported by `next`. Run `next` again after
each state change or commit. Stop whenever user approval or feedback is needed.
If `next` reports `review` or `final-review` and the user's current message
already approves that action, record it with
`{{ computed.spindle_package_manager }} spindle implement continue`.
Prefix commands printed by `next` with `{{ computed.spindle_package_manager }}`.

For a step, load the `private-implement-step` skill. For documentation or domain
modeling, load the skill named by `next` and complete its workflow before
recording that stage as done.

When `next` requests a commit, inspect the changes and commit the applicable
work, including the plan JSON. Do not include unrelated changes. If ownership
of a change is unclear, stop and ask the user. Follow the
`public-ref-commit-format` skill and applicable commit instructions.

After the final commit, verify the working tree is clean and run `next` to
verify completion. If changes remain, stop and ask the user how to handle
them. Leave the plan branch checked out; do not merge or delete it.
