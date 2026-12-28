import { Callout, Code } from "../components/Doc";

export function GettingStarted() {
  return (
    <>
      <h1>Getting started</h1>
      <p className="lead">Install the package, pick an adapter, and render your first AI-native element.</p>

      <Callout kind="warn">
        <strong>Pre-alpha.</strong> The package is not on npm yet and APIs may change. To try it now, clone the
        repository and run <code>pnpm dev</code>.
      </Callout>

      <h2>1. Install</h2>
      <Code lang="bash">{`npm install @ai-native-elements/react`}</Code>
      <p>
        Requires React 18 or later. The package ships ESM and CJS builds, TypeScript types, and a{" "}
        <code>"use client"</code> directive for the Next.js App Router.
      </p>

      <h2>2. Import the styles</h2>
      <Code>{`import "@ai-native-elements/react/styles.css";`}</Code>
      <p>
        Optional but recommended. Everything is themeable through <code>--ane-*</code> custom properties; see{" "}
        <a href="#/theming">Theming</a>.
      </p>

      <h2>3. Add a provider</h2>
      <p>
        <code>AIProvider</code> gives every element below it an adapter (how to reach a model) and a shared result
        cache. Start with the mock adapter. It needs no key and streams scripted text.
      </p>
      <Code>{`
import { AIProvider, createMockAdapter } from "@ai-native-elements/react";

const adapter = createMockAdapter({
  respond: (req) => \`Pretend answer for: \${req.intent}\`,
});

export function Root() {
  return (
    <AIProvider adapter={adapter}>
      <App />
    </AIProvider>
  );
}
`}</Code>

      <h2>4. Render an element</h2>
      <Code>{`
import { AIButton } from "@ai-native-elements/react";

function TitleField() {
  const [title, setTitle] = useState("");
  return (
    <>
      <input value={title} onChange={(e) => setTitle(e.target.value)} />
      <AIButton
        intent="Write a punchy blog post title"
        context={() => document.querySelector("#post")?.textContent ?? ""}
        onApply={(text) => {
          const previous = title;
          setTitle(text);
          return () => setTitle(previous); // optional undo
        }}
      >
        Suggest title
      </AIButton>
    </>
  );
}
`}</Code>

      <h2>5. Connect a real model</h2>
      <p>
        In production, send requests to <em>your</em> backend, which holds the API key. Swap the mock for the endpoint
        adapter:
      </p>
      <Code>{`
import { createEndpointAdapter } from "@ai-native-elements/react";

const adapter = createEndpointAdapter({ url: "/api/ai" });
`}</Code>
      <p>
        See <a href="#/adapters">Adapters</a> for a complete server route example and for OpenAI-compatible and
        Anthropic adapters.
      </p>
    </>
  );
}
