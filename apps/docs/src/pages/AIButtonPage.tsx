import { useRef, useState } from "react";
import { AIButton, AIProvider, type AISignal } from "@ai-native-elements/react";
import { Callout, Code, Demo, PropsTable, Table } from "../components/Doc";
import { failingAdapter, slowAdapter } from "../demo/adapter";

const EMAIL = "Maya: Hey! Are you free Thursday at 3pm to go through the Q3 numbers?";
const ANNOUNCEMENT = "Team: deploy moved to Friday. QA needs more time. Please plan accordingly.";
const ARTICLE =
  "Remote teams that write decisions down ship faster. Async-first doesn't mean no meetings; it means meetings are for debate, not status updates. The hidden cost of remote work is context loss, and documentation is the cure.";

/** Small helper so demos can flash the field they changed. */
function useFlash() {
  const [flash, setFlash] = useState(0);
  return { className: flash ? "field is-flash" : "field", key: flash, trigger: () => setFlash((n) => n + 1) };
}

function ReplyDemo() {
  const [draft, setDraft] = useState("");
  const flash = useFlash();
  return (
    <div className="stack" style={{ maxWidth: 520 }}>
      <div className="mock-card">
        <div className="mock-card__meta">Maya · 9:41 AM</div>
        <p>Hey! Are you free Thursday at 3pm to go through the Q3 numbers?</p>
      </div>
      <textarea
        key={flash.key}
        className={flash.className}
        placeholder="Your reply…"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        aria-label="Reply"
      />
      <div className="toolbar">
        <AIButton
          intent="Reply politely declining, suggest next week instead"
          context={EMAIL}
          onApply={(text) => {
            const previous = draft;
            setDraft(text);
            flash.trigger();
            return () => setDraft(previous);
          }}
        >
          Draft a reply
        </AIButton>
      </div>
    </div>
  );
}

function EditableDemo() {
  const [text, setText] = useState(ANNOUNCEMENT);
  return (
    <div className="stack" style={{ maxWidth: 560 }}>
      <div className="mock-card">
        <p>{text}</p>
      </div>
      <div className="toolbar">
        <AIButton
          variant="soft"
          editable
          intent="Rewrite this to sound friendlier"
          context={() => text}
          onApply={(next) => {
            const previous = text;
            setText(next);
            return () => setText(previous);
          }}
        >
          Make it friendlier
        </AIButton>
        <AIButton
          variant="outline"
          editable
          intent="Rewrite this to sound more formal"
          context={() => text}
          onApply={(next) => {
            const previous = text;
            setText(next);
            return () => setText(previous);
          }}
        >
          More formal
        </AIButton>
      </div>
    </div>
  );
}

function InstantDemo() {
  const [text, setText] = useState("i dont think we will recieve teh package tommorow , sorry");
  const flash = useFlash();
  return (
    <div className="stack" style={{ maxWidth: 520 }}>
      <textarea
        key={flash.key}
        className={flash.className}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Message"
        style={{ minHeight: 70 }}
      />
      <div className="toolbar">
        <AIButton
          size="sm"
          variant="outline"
          preview={false}
          intent="Fix grammar and spelling, keep the meaning"
          context={() => text}
          onApply={(next) => {
            const previous = text;
            setText(next);
            flash.trigger();
            return () => setText(previous);
          }}
        >
          Fix grammar
        </AIButton>
      </div>
    </div>
  );
}

function PrefetchDemo() {
  return (
    <AIProvider adapter={slowAdapter}>
      <div className="row">
        <AIButton variant="outline" intent="Write a title for the article" context={ARTICLE}>
          Without prefetch
        </AIButton>
        <AIButton prefetch="hover" intent="Write a title for the article" context={`${ARTICLE} `}>
          Hover me first
        </AIButton>
      </div>
      <p className="hint" style={{ marginTop: 12 }}>
        Both use an adapter with 1.8s latency. Hover the second button for a moment, then click it.
      </p>
    </AIProvider>
  );
}

function CustomPreviewDemo() {
  const [notes, setNotes] = useState<string[]>([]);
  return (
    <div className="stack" style={{ maxWidth: 560 }}>
      <div className="mock-card">
        <div className="mock-card__meta">Article</div>
        <p>{ARTICLE}</p>
      </div>
      <AIButton
        variant="soft"
        intent="Extract 3 key takeaways, one per line"
        context={ARTICLE}
        renderPreview={({ text }) => (
          <ul className="bullets">
            {text
              .split("\n")
              .filter(Boolean)
              .map((line, i) => (
                <li key={i}>{line}</li>
              ))}
          </ul>
        )}
        onApply={(text) => {
          const previous = notes;
          setNotes(text.split("\n").filter(Boolean));
          return () => setNotes(previous);
        }}
      >
        Key takeaways
      </AIButton>
      {notes.length ? (
        <div className="mock-card">
          <div className="mock-card__meta">Saved to notes</div>
          <ul className="bullets">
            {notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ErrorAndFallbackDemo() {
  const [fallbackUsed, setFallbackUsed] = useState(false);
  return (
    <div className="row" style={{ alignItems: "flex-start" }}>
      <AIProvider adapter={failingAdapter}>
        <AIButton intent="Summarize">Failing model</AIButton>
      </AIProvider>
      {/* Escape the docs provider: no adapter at all. */}
      <AIProvider>
        <div className="stack" style={{ gap: 6 }}>
          <AIButton variant="outline" intent="Summarize" fallback={() => setFallbackUsed(true)}>
            No model + fallback
          </AIButton>
          {fallbackUsed ? <span className="hint">Fallback ran: opened the manual editor instead.</span> : null}
        </div>
        <AIButton variant="outline" intent="Summarize">
          No model
        </AIButton>
      </AIProvider>
    </div>
  );
}

function SignalsDemo() {
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const onSignal = (signal: AISignal) => {
    const { type, ...rest } = signal;
    const detail = JSON.stringify(rest, (key, value) =>
      key === "text" && typeof value === "string" && value.length > 40 ? `${value.slice(0, 40)}…` : value,
    );
    setLog((l) => [...l, `${type} ${detail === "{}" ? "" : detail}`]);
    requestAnimationFrame(() => logRef.current?.scrollTo({ top: 1e6 }));
  };
  return (
    <>
      <AIButton editable intent="Write a tweet about async work" onApply={() => () => undefined} onSignal={onSignal}>
        Draft tweet
      </AIButton>
      <div className="log" ref={logRef}>
        {log.map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>
    </>
  );
}

export function AIButtonPage() {
  return (
    <>
      <h1>AIButton</h1>
      <p className="lead">
        A button you give an <em>intent</em> instead of a click handler. It reads context, streams a proposal, and lets
        the user accept, edit, regenerate or discard it, with undo afterwards.
      </p>

      <Code>{`import { AIButton } from "@ai-native-elements/react";`}</Code>

      <Demo
        title="Draft a reply"
        description="The default flow: stream → review → accept → undo. Click while it's generating to stop."
        code={`
<AIButton
  intent="Reply politely declining, suggest next week instead"
  context={email}
  onApply={(text) => {
    const previous = draft;
    setDraft(text);
    return () => setDraft(previous); // returning a function enables Undo
  }}
>
  Draft a reply
</AIButton>
`}
      >
        <ReplyDemo />
      </Demo>

      <Callout kind="tip">
        <strong>The intent is not the label.</strong> <code>intent</code> tells the model what to do and is never shown
        to the user. The label is <code>children</code>, so you control the copy. If you omit <code>children</code>,
        the intent is used as the label. Buttons that choose their own action and label from context are planned as{" "}
        <a href="#/roadmap">AISuggestedActions</a>.
      </Callout>

      <Demo
        title="Edit before accepting"
        description="With editable, the proposal becomes a text field the user can refine. Edits are reported in signals."
        code={`
<AIButton
  editable
  variant="soft"
  intent="Rewrite this to sound friendlier"
  context={() => text}
  onApply={(next) => { const prev = text; setText(next); return () => setText(prev); }}
>
  Make it friendlier
</AIButton>
`}
      >
        <EditableDemo />
      </Demo>

      <Demo
        title="Apply instantly, undo after"
        description="For low-risk actions, set preview={false}: the result applies immediately and an Undo button appears."
        code={`
<AIButton
  preview={false}
  size="sm"
  variant="outline"
  intent="Fix grammar and spelling, keep the meaning"
  context={() => text}
  onApply={(next) => { const prev = text; setText(next); return () => setText(prev); }}
>
  Fix grammar
</AIButton>
`}
      >
        <InstantDemo />
      </Demo>

      <Demo
        title="Prefetch on hover"
        description="Generation starts when the pointer lands on the button. By the time the user clicks, the answer is often ready. Results are cached."
        code={`
<AIButton prefetch="hover" intent="Write a title for the article" context={article}>
  Suggest title
</AIButton>

// or: prefetch="visible" starts when the button scrolls into view
`}
      >
        <PrefetchDemo />
      </Demo>

      <Demo
        title="Custom preview"
        description="renderPreview controls how the proposal is displayed. Here the text is rendered as a list."
        code={`
<AIButton
  intent="Extract 3 key takeaways, one per line"
  context={article}
  renderPreview={({ text }) => (
    <ul>{text.split("\\n").filter(Boolean).map((l, i) => <li key={i}>{l}</li>)}</ul>
  )}
  onApply={(text) => saveNotes(text.split("\\n"))}
>
  Key takeaways
</AIButton>
`}
      >
        <CustomPreviewDemo />
      </Demo>

      <Demo
        title="Variants & sizes"
        code={`
<AIButton variant="solid" />   // default
<AIButton variant="soft" />
<AIButton variant="outline" />
<AIButton variant="ghost" />
<AIButton size="sm" | "md" | "lg" />
<AIButton icon={null} />       // hide the sparkle
`}
      >
        <div className="stack">
          <div className="row">
            <AIButton intent="Write a tweet about async work">Solid</AIButton>
            <AIButton variant="soft" intent="Write a tweet about async work">
              Soft
            </AIButton>
            <AIButton variant="outline" intent="Write a tweet about async work">
              Outline
            </AIButton>
            <AIButton variant="ghost" intent="Write a tweet about async work">
              Ghost
            </AIButton>
          </div>
          <div className="row">
            <AIButton size="sm" intent="Write a tweet about async work">
              Small
            </AIButton>
            <AIButton size="md" intent="Write a tweet about async work">
              Medium
            </AIButton>
            <AIButton size="lg" intent="Write a tweet about async work">
              Large
            </AIButton>
            <AIButton icon={null} variant="outline" intent="Write a tweet about async work">
              No icon
            </AIButton>
          </div>
        </div>
      </Demo>

      <Demo
        title="Errors & fallback"
        description="Failures show a message with Retry. With no adapter, the button runs your fallback, or disables itself with an explanation."
        code={`
<AIButton intent="Summarize">Failing model</AIButton>

<AIButton intent="Summarize" fallback={() => openManualEditor()}>
  No model + fallback
</AIButton>
`}
      >
        <ErrorAndFallbackDemo />
      </Demo>

      <Demo
        title="Signals"
        description="Every interaction emits a structured signal. Send them to analytics to learn whether the AI is helping."
        code={`
<AIButton
  intent="Write a tweet about async work"
  onSignal={(signal) => analytics.track(\`ai.\${signal.type}\`, signal)}
/>
`}
      >
        <SignalsDemo />
      </Demo>

      <h2>Keyboard & accessibility</h2>
      <Table
        head={["Interaction", "Behaviour"]}
        rows={[
          ["Enter / Space on the button", "Starts generating. While busy, stops."],
          ["Escape", "Stops generation, or discards the proposal and returns focus to the button."],
          ["Proposal ready", "Focus moves to Accept (when focus was inside the element)."],
          ["Screen readers", "The button is aria-busy while generating; the proposal is announced through a polite live region; aria-expanded / aria-controls link the button to the panel."],
          ["Errors", "Rendered with role=\"alert\"."],
          ["Motion", "Animations are disabled under prefers-reduced-motion."],
        ]}
      />

      <h2>Props</h2>
      <PropsTable
        rows={[
          { name: "intent", type: "string", description: "What should happen, in plain language. Sent to the model, never shown." },
          { name: "children", type: "ReactNode", default: "intent", description: "The idle label." },
          {
            name: "context",
            type: "string | () => string | Promise<string>",
            description: "What the model operates on. Functions are resolved when the button triggers.",
          },
          {
            name: "onApply",
            type: "(text) => void | UndoFn | Promise<…>",
            description: "Apply the result. Return a function to enable Undo.",
          },
          { name: "preview", type: "boolean", default: "true", description: "Review before applying. false = apply immediately (with undo)." },
          { name: "editable", type: "boolean", default: "false", description: "Let the user edit the proposal before accepting." },
          { name: "prefetch", type: '"hover" | "visible" | false', default: "false", description: "Start generating early. Results are cached." },
          { name: "panel", type: '"popover" | "inline"', default: '"popover"', description: "Float the proposal, or render it in the document flow." },
          { name: "renderPreview", type: "({ text, status, action }) => ReactNode", description: "Custom proposal rendering." },
          { name: "fallback", type: "() => void", description: "Runs on click when no adapter is available." },
          { name: "variant", type: '"solid" | "soft" | "outline" | "ghost"', default: '"solid"', description: "Visual style." },
          { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Size." },
          { name: "icon", type: "ReactNode | null", default: "sparkle", description: "Leading icon. null hides it." },
          { name: "labels", type: "Partial<AIButtonLabels>", description: "Override built-in copy (Accept, Undo, Thinking…) for i18n." },
          { name: "undoTimeout", type: "number", default: "6000", description: "How long Undo stays available (ms)." },
          { name: "cache", type: "boolean", default: "true", description: "Reuse results for identical requests." },
          { name: "adapter", type: "AIAdapter", description: "Override the provider's adapter." },
          { name: "system", type: "string", description: "Override the system instruction." },
          { name: "metadata", type: "Record<string, unknown>", description: "Forwarded to the adapter." },
          { name: "onResult", type: "(text) => void", description: "A generation completed." },
          { name: "onDiscard / onUndo", type: "(text) => void", description: "The user discarded or undid." },
          { name: "onError", type: "(error) => void", description: "Generation or apply failed." },
          { name: "onSignal", type: "(signal: AISignal) => void", description: "Structured feedback for analytics/evals." },
          { name: "onClick", type: "(event) => void", description: "Runs first. Call event.preventDefault() to cancel generation." },
          { name: "ref", type: "AIButtonHandle", description: "{ button, action }: drive it imperatively, e.g. ref.current.action.run()." },
          { name: "…button props", type: "ButtonHTMLAttributes", description: "Forwarded to the underlying <button>." },
        ]}
      />

      <h2>State attributes</h2>
      <p>
        The wrapper (<code>.ane-ai-button</code>) and the button (<code>.ane-btn</code>) both carry{" "}
        <code>data-state</code> with the current lifecycle state: <code>idle</code>, <code>thinking</code>,{" "}
        <code>streaming</code>, <code>review</code>, <code>applied</code> or <code>error</code>.
      </p>
    </>
  );
}
