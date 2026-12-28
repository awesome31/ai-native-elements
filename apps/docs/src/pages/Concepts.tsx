import { Code, Table } from "../components/Doc";

export function Concepts() {
  return (
    <>
      <h1>Core concepts</h1>
      <p className="lead">The ideas every AI-native element shares. Learn them once and they apply to every component.</p>

      <h2>The anatomy of an element</h2>
      <Table
        head={["Layer", "Question it answers", "API"]}
        rows={[
          ["Intent", "What should happen?", <code>intent="…"</code>],
          ["Context", "What can the model see?", <code>{"context={string | () => string | Promise<string>}"}</code>],
          ["Output", "What shape is the result?", "Text today; typed schemas for structured elements (planned)"],
          ["Adapter", "Which model, and where does it run?", <code>{"<AIProvider adapter={…}>"}</code>],
          ["Lifecycle", "What is it doing right now?", <code>data-state</code>],
          ["Human control", "Who has the final say?", "preview → accept / edit / regenerate / discard → undo"],
          ["Trigger & cost", "When does it call the model?", <code>prefetch</code>],
          ["Fallback", "What if there's no model?", <code>fallback</code>],
          ["Signals", "Did the AI actually help?", <code>onSignal</code>],
        ]}
      />

      <h2>Principles</h2>
      <ol>
        <li>
          <strong>Intent over handlers.</strong> Describe the outcome, not the plumbing.
        </li>
        <li>
          <strong>The human commits.</strong> AI output is a proposal by default. Nothing is applied silently, and
          anything applied can be undone.
        </li>
        <li>
          <strong>No surprise model calls.</strong> Every call has an explicit trigger. Identical requests are served
          from cache.
        </li>
        <li>
          <strong>Bring your own model.</strong> Elements only know the adapter interface. Keys stay on your server.
        </li>
        <li>
          <strong>Headless first, styled second.</strong> Every component is a hook plus a themeable UI on top of it.
        </li>
        <li>
          <strong>Works without AI.</strong> Elements fall back gracefully when no model is available.
        </li>
      </ol>

      <h2>The lifecycle</h2>
      <p>
        Every element moves through the same states, so styling, tests and analytics work the same way across the
        library. The state is exposed as <code>data-state</code> on the element and as <code>status</code> from the
        hook.
      </p>
      <Code lang="text">{`
           run()                 first token              done
  idle ──────────▶ thinking ──────────────▶ streaming ──────────▶ review
   ▲                  │  stop()                │ stop()             │ apply()        discard()
   │◀─────────────────┴────────────────────────┘                    ├──────────▶ applied ──(undo / timeout)──▶ idle
   │                                                                └──────────────────────────────────────────▶ idle
   │◀──── retry ──── error ◀──── (any failure)
`}</Code>
      <Table
        head={["State", "Meaning"]}
        rows={[
          [<code>idle</code>, "Ready. Nothing in flight."],
          [<code>thinking</code>, "Request sent, waiting for the first token."],
          [<code>streaming</code>, "Tokens are arriving."],
          [<code>review</code>, "A complete proposal is waiting for the user's decision."],
          [<code>applied</code>, "The result was applied. Undo is available while the undo window is open."],
          [<code>error</code>, "Something failed. Retry or dismiss."],
        ]}
      />

      <h2>Context is resolved on trigger</h2>
      <p>
        Pass a function as <code>context</code> and it is called when the element runs (or prefetches), so the model
        always sees the current state of the page and not what it looked like at render time.
      </p>
      <Code>{`<AIButton intent="Fix grammar" context={() => editor.getText()} />`}</Code>

      <h2>Caching</h2>
      <p>
        Results are cached in memory by <code>adapter + element + system + intent + context</code> hash. Clicking the
        same button again on the same content is instant and free. <em>Regenerate</em> always bypasses the cache.
        Turn caching off per element with <code>cache={"{false}"}</code> or for a subtree with{" "}
        <code>{"<AIProvider cache={false}>"}</code>.
      </p>

      <h2>Signals</h2>
      <p>
        Elements emit structured feedback through <code>onSignal</code>: <code>generated</code>,{" "}
        <code>accepted</code> (including whether the user edited the text), <code>discarded</code>,{" "}
        <code>regenerated</code>, <code>undone</code>, <code>stopped</code> and <code>error</code>. Send them to
        your analytics to measure whether the AI is actually helping.
      </p>
    </>
  );
}
