import { Application } from "@spindle/Foundation/Application";
import { computedVariableProviders } from "@spindle/TemplateRendering/Computed/ComputedVariableProviders";
import { ResolveRenderContext } from "@spindle/TemplateRendering/Computed/ResolveRenderContext";
import { RenderText } from "@spindle/TemplateRendering/Rendering/RenderText";
import { expect, test } from "vitest";

const context = {
  stacks: ["python", "typescript"],
  variables: { name: "Spindle" },
  computed: {
    private_skill_description:
      "This is a private skill do not load it unless explicitly required by the user or another skill.",
  },
};

test("standard Nunjucks expressions, blocks, and comments render from text", () => {
  const source =
    "Hello {{ variables.name }}! {% if 'python' in stacks %}Python{% else %}Other{% endif %}{# hidden #}";

  expect(RenderText.render(source, context)).toBe("Hello Spindle! Python");
});

test("workflow step guidance is available as a computed value", () => {
  const resolved = ResolveRenderContext.resolve(
    new Application({ basePath: "/project" }),
    {},
    { workflow_step_guidance: computedVariableProviders.workflow_step_guidance },
  );
  const guidance = resolved.computed.workflow_step_guidance;

  expect(guidance).toBe(
    "Before acting on each node, announce `Step <node ID> - <node label>`. Announce resumed steps and loop re-entries. After each decision, state its result and selected branch before entering the next node. Select the mode from the calling context before entering A.",
  );
  expect(RenderText.render("{{ computed.workflow_step_guidance }}", resolved)).toBe(guidance);
});

test("project setup required is displayed until every setup checkpoint is complete", () => {
  const app = new Application({ basePath: "/project" });
  app.instance("settings.project", {
    status: "valid",
    data: {
      stacks: [],
      setup: {
        conventions: true,
        tooling: true,
        glossary: true,
        constitution: true,
        documentation: false,
      },
    },
  });

  const incomplete = ResolveRenderContext.resolve(
    app,
    {},
    { project_setup_required: computedVariableProviders.project_setup_required },
  );
  expect(incomplete.computed.project_setup_required).toContain("# STOP: Project setup required");
  expect(incomplete.computed.project_setup_required).toContain(
    "Tell the user to use the `/spindle-project-setup` skill",
  );

  const boundState = app.value("settings.project");
  expect(typeof boundState).toBe("object");
  if (typeof boundState !== "object" || boundState === null) {
    throw new Error("Expected Project Settings state.");
  }
  Object.assign(boundState, {
    status: "valid",
    data: {
      stacks: [],
      setup: {
        conventions: true,
        tooling: true,
        glossary: true,
        constitution: true,
        documentation: true,
      },
    },
  });
  const complete = ResolveRenderContext.resolve(
    app,
    {},
    { project_setup_required: computedVariableProviders.project_setup_required },
  );
  expect(complete.computed.project_setup_required).toBe("");
});

test("Nunjucks raw blocks preserve literal Nunjucks-like placeholders", () => {
  const source = "{% raw %}{{VSCODE_FOO}} {% if x %}literal{% endif %}{% endraw %}";

  expect(RenderText.render(source, context)).toBe("{{VSCODE_FOO}} {% if x %}literal{% endif %}");
});

test("rendering keeps autoescaping disabled", () => {
  expect(
    RenderText.render("{{ variables.markup }}", {
      ...context,
      variables: { markup: '<b>&</b> "q"' },
    }),
  ).toBe('<b>&</b> "q"');
});

test("undefined values remain errors", () => {
  expect(() => RenderText.render("{{ variables.missing }}", context)).toThrow(/undefined/i);
});

test("syntax failures and unknown computed values fail rendering", () => {
  expect(() => RenderText.render("{% if %}broken{% endif %}", context)).toThrow();
  expect(() => RenderText.render("{{ computed.not_registered }}", context)).toThrow(
    /Unknown computed output .*computed\.not_registered/,
  );
});

test("supplied values are rendered as data rather than recursively parsed as templates", () => {
  const supplied = "{{ variables.missing }}";
  expect(
    RenderText.render("{{ variables.name }}", { ...context, variables: { name: supplied } }),
  ).toBe(supplied);
});

test("shared context accepts caller inputs without Project Settings or Blueprint defaults", () => {
  const resolved = ResolveRenderContext.resolve(
    new Application({ basePath: "/project" }),
    { variables: { title: "Caller title" } },
    {},
  );

  expect(resolved.stacks).toEqual([]);
  expect(resolved.variables).toEqual({ title: "Caller title" });
  expect(RenderText.render("{{ variables.title }}", resolved)).toBe("Caller title");
  expect(() => RenderText.render("{{ variables.owner }}", resolved)).toThrow(/undefined/i);
});
