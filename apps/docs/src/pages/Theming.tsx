import { AIButton } from "@ai-native-elements/react";
import { Code, Demo, Table } from "../components/Doc";

export function Theming() {
  return (
    <>
      <h1>Theming</h1>
      <p className="lead">
        Styles are plain CSS: custom properties for tokens, <code>data-*</code> attributes for state. No CSS-in-JS
        and no runtime cost.
      </p>

      <h2>Tokens</h2>
      <Table
        head={["Property", "Purpose"]}
        rows={[
          [<code>--ane-accent</code>, "Primary AI color"],
          [<code>--ane-accent-2</code>, "Second gradient stop"],
          [<code>--ane-gradient</code>, "The AI gradient (solid buttons, badges, caret)"],
          [<code>--ane-fg / --ane-muted</code>, "Text colors"],
          [<code>--ane-bg / --ane-surface</code>, "Backgrounds"],
          [<code>--ane-border</code>, "Borders"],
          [<code>--ane-radius / --ane-panel-radius</code>, "Corner radii"],
          [<code>--ane-panel-width</code>, "Preview panel width"],
          [<code>--ane-font</code>, "Font family"],
          [<code>--ane-shadow / --ane-focus</code>, "Elevation and focus ring"],
        ]}
      />

      <Demo
        title="Scoped overrides"
        description="Set tokens on any parent element to restyle everything inside it."
        code={`
<div style={{ "--ane-accent": "#0e9f6e", "--ane-accent-2": "#3bc9db", "--ane-radius": "999px" }}>
  <AIButton intent="Write a tweet about async work">Draft tweet</AIButton>
</div>
`}
      >
        <div className="row">
          <AIButton intent="Write a tweet about async work">Default</AIButton>
          <div
            style={
              {
                "--ane-accent": "#0e9f6e",
                "--ane-accent-2": "#3bc9db",
                "--ane-radius": "999px",
              } as React.CSSProperties
            }
          >
            <AIButton intent="Write a tweet about async work">Teal pill</AIButton>
          </div>
          <div
            style={
              {
                "--ane-accent": "#ea580c",
                "--ane-accent-2": "#facc15",
                "--ane-radius": "4px",
              } as React.CSSProperties
            }
          >
            <AIButton intent="Write a tweet about async work">Sunset square</AIButton>
          </div>
        </div>
      </Demo>

      <h2>Dark mode</h2>
      <p>
        The default theme follows <code>prefers-color-scheme</code>. Force a mode by adding <code>ane-dark</code> or{" "}
        <code>ane-light</code> to the <code>{"<html>"}</code> element. The theme switcher in this site's header does
        exactly that.
      </p>

      <h2>Styling states</h2>
      <Code lang="css">{`
/* Every element exposes its lifecycle state */
.ane-ai-button[data-state="review"] .ane-panel { border-color: var(--ane-accent); }
.ane-btn[data-state="thinking"] { cursor: progress; }

/* Variants and sizes */
.ane-btn[data-variant="outline"] { … }
.ane-btn[data-size="lg"] { … }
`}</Code>
      <p>
        Animations respect <code>prefers-reduced-motion</code>.
      </p>
    </>
  );
}
