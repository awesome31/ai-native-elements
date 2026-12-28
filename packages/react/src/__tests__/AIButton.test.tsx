import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AIButton, AIProvider, createMockAdapter, type AIAdapter, type AISignal } from "../index";

const fast = (respond: string | ((intent: string, context?: string) => string) = "Hello there") =>
  createMockAdapter({
    latency: 0,
    tokenDelay: 0,
    respond: (req) => (typeof respond === "string" ? respond : respond(req.intent, req.context)),
  });

function setup(ui: React.ReactElement, adapter: AIAdapter | undefined = fast()) {
  const user = userEvent.setup();
  render(<AIProvider adapter={adapter}>{ui}</AIProvider>);
  return { user };
}

describe("AIButton", () => {
  it("streams a proposal and applies it on accept", async () => {
    const onApply = vi.fn();
    const { user } = setup(
      <AIButton intent="Say hi" onApply={onApply}>
        Generate
      </AIButton>,
    );

    await user.click(screen.getByRole("button", { name: /generate/i }));
    const region = await screen.findByRole("region", { name: /ai suggestion/i });
    await waitFor(() => expect(region).toHaveTextContent("Hello there"));
    expect(onApply).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /accept/i }));
    expect(onApply).toHaveBeenCalledWith("Hello there");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /applied/i })).toBeInTheDocument();
  });

  it("passes intent and resolved context to the adapter", async () => {
    const generate = vi.fn(async () => "ok");
    const { user } = setup(
      <AIButton intent="Summarize" context={() => "the doc"}>
        Go
      </AIButton>,
      { name: "spy", generate },
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    await screen.findByRole("button", { name: /accept/i });
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({ intent: "Summarize", context: "the doc", element: "ai-button" }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("discards without applying", async () => {
    const onApply = vi.fn();
    const onDiscard = vi.fn();
    const { user } = setup(
      <AIButton intent="x" onApply={onApply} onDiscard={onDiscard}>
        Go
      </AIButton>,
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    await user.click(await screen.findByRole("button", { name: /discard/i }));
    expect(onApply).not.toHaveBeenCalled();
    expect(onDiscard).toHaveBeenCalledWith("Hello there");
    expect(screen.getByRole("button", { name: /go/i })).toBeInTheDocument();
  });

  it("supports undo when onApply returns a function", async () => {
    const revert = vi.fn();
    const { user } = setup(
      <AIButton intent="x" onApply={() => revert}>
        Go
      </AIButton>,
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    await user.click(await screen.findByRole("button", { name: /accept/i }));
    await user.click(screen.getByRole("button", { name: /undo/i }));
    expect(revert).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: /go/i })).toBeInTheDocument();
  });

  it("applies immediately when preview is off", async () => {
    const onApply = vi.fn();
    const { user } = setup(
      <AIButton intent="x" preview={false} onApply={onApply}>
        Go
      </AIButton>,
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    await waitFor(() => expect(onApply).toHaveBeenCalledWith("Hello there"));
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("applies the edited text when editable", async () => {
    const onApply = vi.fn();
    const signals: AISignal[] = [];
    const { user } = setup(
      <AIButton intent="x" editable onApply={onApply} onSignal={(s) => signals.push(s)}>
        Go
      </AIButton>,
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    const editor = await screen.findByRole("textbox");
    await user.clear(editor);
    await user.type(editor, "Edited");
    await user.click(screen.getByRole("button", { name: /accept/i }));
    expect(onApply).toHaveBeenCalledWith("Edited");
    expect(signals).toContainEqual({ type: "accepted", text: "Edited", edited: true });
  });

  it("can be stopped while generating", async () => {
    const slow = createMockAdapter({ latency: 5000, respond: () => "never" });
    const signals: AISignal[] = [];
    const { user } = setup(
      <AIButton intent="x" onSignal={(s) => signals.push(s)}>
        Go
      </AIButton>,
      slow,
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    const stop = screen.getByRole("button", { name: /stop generating/i, busy: true });
    await user.click(stop);
    expect(screen.getByRole("button", { name: /go/i })).toBeInTheDocument();
    expect(signals).toContainEqual({ type: "stopped" });
  });

  it("shows an error with retry", async () => {
    let fail = true;
    const adapter: AIAdapter = {
      name: "flaky",
      generate: async () => {
        if (fail) throw new Error("Model unavailable");
        return "Recovered";
      },
    };
    const onError = vi.fn();
    const { user } = setup(
      <AIButton intent="x" onError={onError}>
        Go
      </AIButton>,
      adapter,
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Model unavailable");
    expect(onError).toHaveBeenCalled();
    fail = false;
    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByRole("region")).toHaveTextContent("Recovered");
  });

  it("caches identical requests and regenerate bypasses the cache", async () => {
    let n = 0;
    const generate = vi.fn(async () => `result ${++n}`);
    const signals: AISignal[] = [];
    const { user } = setup(
      <AIButton intent="x" context="same" onSignal={(s) => signals.push(s)}>
        Go
      </AIButton>,
      { name: "counter", generate },
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    await user.click(await screen.findByRole("button", { name: /discard/i }));
    await user.click(screen.getByRole("button", { name: /go/i }));
    expect(await screen.findByRole("region")).toHaveTextContent("result 1");
    expect(generate).toHaveBeenCalledTimes(1);
    expect(signals.filter((s) => s.type === "generated").map((s) => (s as { cached: boolean }).cached)).toEqual([
      false,
      true,
    ]);

    await user.click(screen.getByRole("button", { name: /regenerate/i }));
    await waitFor(() => expect(screen.getByRole("region")).toHaveTextContent("result 2"));
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("prefetches on hover and reuses the in-flight request", async () => {
    const generate = vi.fn(async () => "prefetched");
    const { user } = setup(
      <AIButton intent="x" prefetch="hover">
        Go
      </AIButton>,
      { name: "pf", generate },
    );
    const button = screen.getByRole("button", { name: /go/i });
    await user.hover(button);
    await user.click(button);
    expect(await screen.findByRole("region")).toHaveTextContent("prefetched");
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("uses the fallback when no adapter is available", async () => {
    const fallback = vi.fn();
    const user = userEvent.setup();
    render(
      <AIButton intent="x" fallback={fallback}>
        Go
      </AIButton>,
    );
    await user.click(screen.getByRole("button", { name: /go/i }));
    expect(fallback).toHaveBeenCalledOnce();
  });

  it("is disabled without an adapter or fallback", () => {
    render(<AIButton intent="x">Go</AIButton>);
    expect(screen.getByRole("button", { name: /go/i })).toBeDisabled();
  });

  it("discards with Escape", async () => {
    const { user } = setup(<AIButton intent="x">Go</AIButton>);
    await user.click(screen.getByRole("button", { name: /go/i }));
    await screen.findByRole("button", { name: /accept/i });
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});
