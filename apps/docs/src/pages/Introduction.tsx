import { useState } from "react";
import { AIButton } from "@ai-native-elements/react";
import { Code } from "../components/Doc";

export function Introduction() {
  const [draft, setDraft] = useState("");
  return (
    <>
      <div className="hero">
        <h1>
          UI elements with a model <span className="gradient-text">built in</span>.
        </h1>
        <p className="lead">
          Give a component an intent, not a handler. It reads context, streams a proposal, and leaves the final
          decision to the user, with undo.
        </p>
        <div className="stack" style={{ maxWidth: 520 }}>
          <div className="mock-card">
            <div className="mock-card__meta">Maya · 9:41 AM</div>
            <p>Hey! Are you free Thursday at 3pm to go through the Q3 numbers?</p>
          </div>
          <textarea
            className="field"
            placeholder="Your reply…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Reply"
          />
          <div className="toolbar">
            <AIButton
              intent="Reply politely declining, suggest next week instead"
              context="Maya: Are you free Thursday at 3pm to go through the Q3 numbers?"
              onApply={(text) => {
                const previous = draft;
                setDraft(text);
                return () => setDraft(previous);
              }}
            >
              Decline nicely
            </AIButton>
            <AIButton
              variant="outline"
              intent="Reply accepting the meeting"
              context="Maya: Are you free Thursday at 3pm to go through the Q3 numbers?"
              onApply={(text) => {
                const previous = draft;
                setDraft(text);
                return () => setDraft(previous);
              }}
            >
              Accept
            </AIButton>
          </div>
        </div>
      </div>

      <h2>Why</h2>
      <p>
        Today, every "AI feature" means rebuilding the same pieces by hand: the fetch call, loading states, streaming,
        cancellation, errors, caching, a review step, undo, accessibility. <strong>ai-native-elements</strong> builds
        those into the component, so a model-powered button is as easy to use as a regular one.
      </p>

      <Code>{`
<AIButton
  intent="Reply politely declining, suggest next week instead"
  context={() => thread.text}
  onApply={(reply) => {
    const previous = draft;
    setDraft(reply);
    return () => setDraft(previous); // makes it undoable
  }}
>
  Decline nicely
</AIButton>
`}</Code>

      <h2>What you get with every element</h2>
      <div className="grid">
        {[
          ["Intent over handlers", "Describe the outcome in plain language. Context is read when the element triggers."],
          ["Human in the loop", "Results are proposals: accept, edit, regenerate or discard. Applied results can be undone."],
          ["Streaming built in", "Tokens render as they arrive, with skeletons, a caret and stop-on-click."],
          ["Any model", "One small adapter interface. Keep keys on your server, or prototype with the mock."],
          ["No surprise calls", "Explicit triggers, content-hash caching, opt-in prefetch."],
          ["Accessible", "aria-busy, polite live regions, Escape to stop or discard, focus management."],
        ].map(([title, body]) => (
          <div className="card" key={title}>
            <h4>{title}</h4>
            <p>{body}</p>
          </div>
        ))}
      </div>

      <p>
        Start with <a href="#/getting-started">Getting started</a>, or jump to{" "}
        <a href="#/button">AIButton</a>.
      </p>
    </>
  );
}
