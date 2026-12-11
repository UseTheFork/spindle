---
name: private-implement-step
description: "Implement the current approved implementation plan step."
user-invocable: false
metadata:
  spindle:
    version: 1.0.1
---

# Implement a Step

Use `{{ computed.spindle_package_manager }} spindle implement next` to read the current step and its expected outcome.
Implement the step in the current checkout.
Choose appropriate checks for the work; the CLI does not store verification summaries.
If a required check fails, resolve the failure before marking the step done.
If it cannot be resolved, stop and ask the user.
A user may explicitly approve proceeding past a failure identified as pre-existing.

If the plan needs a new or changed step, use `{{ computed.spindle_package_manager }} spindle implement step add` or
`{{ computed.spindle_package_manager }} spindle implement step update`. Present the revision and ask for approval.
After approval, run `{{ computed.spindle_package_manager }} spindle implement approve` before proceeding.

When the step is complete, run `{{ computed.spindle_package_manager }} spindle implement done`, summarize the result and checks to the user, and ask whether to continue.
If the user requests corrections, run `{{ computed.spindle_package_manager }} spindle implement resume`, make the corrections, and ask again.
Do not commit or start the next step until the user says to continue.
After approval, run `{{ computed.spindle_package_manager }} spindle implement continue`, then `{{ computed.spindle_package_manager }} spindle implement next`.
