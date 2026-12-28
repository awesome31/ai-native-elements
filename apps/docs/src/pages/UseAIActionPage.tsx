import { useState } from "react";
import { useAIAction } from "@ai-native-elements/react";
import { Code, Demo, Table } from "../components/Doc";

function HeadlessDemo() {
  const [title, setTitle] = useState("");
  const action = useAIAction({
    intent: "Write a title for the article",
    context: "Remote teams that write decisions down ship faster.",
    onApply: (text) => {
      const prev = title;
      setTitle(text);
      return () => setTitle(prev);
    },
  });

  return (
    <div className="stack" style={{ maxWidth: 520 }}>
      <input
        className="field"
        style={{ minHeight: 0, height: 40 }}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Post title"
        aria-label="Post title"
      />
      <div className="row">
        <button className="demo__toggle" onClick={action.isBusy ? action.stop : action.run}>
          {action.isBusy ? "Stop" : "✨ Suggest"}
        </button>
        <code>status: {action.status}</code>
      </div>
      {action.text && action.status !== "applied" ? (
        <div className="mock-card">
          <p>{action.text}</p>
          {action.status === "review" ? (
            <div className="row" style={{ marginTop: 8 }}>
              <button className="demo__toggle" onClick={() => action.apply()}>
                Use it
              </button>
              <button className="demo__toggle" onClick={action.regenerate}>
                Another
              </button>
              <button className="demo__toggle" onClick={action.discard}>
                Nah
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {action.canUndo ? (
        <button className="demo__toggle" style={{ justifySelf: "start" }} onClick={action.undo}>
          Undo
        </button>
      ) : null}
    </div>
  );
}

export function UseAIActionPage() {
  return (
    <>
      <h1>useAIAction</h1>
      <p className="lead">
        The headless engine behind <code>AIButton</code>: lifecycle, streaming, cancellation, caching, prefetch,
        apply and undo. Bring your own markup.
      </p>

      <Demo
        title="Fully custom UI"
        description="Same behaviour as AIButton, rendered with plain elements."
        code={`
const action = useAIAction({
  intent: "Write a title for the article",
  context: () => article,
  onApply: (text) => { const prev = title; setTitle(text); return () => setTitle(prev); },
});

<button onClick={action.isBusy ? action.stop : action.run}>
  {action.isBusy ? "Stop" : "✨ Suggest"}
</button>
{action.status === "review" && (
  <>
    <p>{action.text}</p>
    <button onClick={() => action.apply()}>Use it</button>
    <button onClick={action.regenerate}>Another</button>
    <button onClick={action.discard}>Nah</button>
  </>
)}
{action.canUndo && <button onClick={action.undo}>Undo</button>}
`}
      >
        <HeadlessDemo />
      </Demo>

      <h2>Options</h2>
      <p>
        Same as <a href="#/button">AIButton</a>'s behaviour props: <code>intent</code>, <code>context</code>,{" "}
        <code>system</code>, <code>adapter</code>, <code>metadata</code>, <code>preview</code>, <code>cache</code>,{" "}
        <code>undoTimeout</code>, <code>onResult</code>, <code>onApply</code>, <code>onDiscard</code>,{" "}
        <code>onUndo</code>, <code>onError</code>, <code>onSignal</code>, plus <code>element</code> (a name sent with
        each request).
      </p>

      <h2>Returns</h2>
      <Table
        head={["Member", "Type", "Description"]}
        rows={[
          [<code>status</code>, <code>AIActionStatus</code>, "idle | thinking | streaming | review | applied | error"],
          [<code>text</code>, <code>string</code>, "Streamed, then final, text."],
          [<code>error</code>, <code>Error | null</code>, "The last failure."],
          [<code>isBusy</code>, <code>boolean</code>, "thinking or streaming."],
          [<code>canUndo</code>, <code>boolean</code>, "An applied result can still be undone."],
          [<code>hasAdapter</code>, <code>boolean</code>, "An adapter is available."],
          [<code>run()</code>, <code>Promise&lt;void&gt;</code>, "Generate (served from cache when possible)."],
          [<code>stop()</code>, <code>void</code>, "Abort generation and return to idle."],
          [<code>regenerate()</code>, <code>Promise&lt;void&gt;</code>, "Generate again, bypassing the cache."],
          [<code>apply(edited?)</code>, <code>Promise&lt;void&gt;</code>, "Apply the current text, or an edited version."],
          [<code>discard()</code>, <code>void</code>, "Throw the proposal away."],
          [<code>undo()</code>, <code>Promise&lt;void&gt;</code>, "Run the undo function returned by onApply."],
          [<code>prefetch()</code>, <code>Promise&lt;void&gt;</code>, "Start generating in the background."],
          [<code>reset()</code>, <code>void</code>, "Abort everything and clear state."],
        ]}
      />

      <h2>Signals</h2>
      <Code>{`
type AISignal =
  | { type: "generated"; text: string; cached: boolean; durationMs: number }
  | { type: "accepted"; text: string; edited: boolean }
  | { type: "discarded"; text: string }
  | { type: "regenerated"; previous: string }
  | { type: "undone"; text: string }
  | { type: "stopped" }
  | { type: "error"; error: Error };
`}</Code>
    </>
  );
}
