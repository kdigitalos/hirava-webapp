"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import metaGif from "@/assets/meta.gif";

import { HeaderOverlay } from "./HeaderOverlay";
import { useHeaderPanel } from "./useHeaderPanel";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

const WELCOME: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "This assistant chat is not connected yet. Use Ask Me for support or the AI tools within your recruitment workflows.",
};

export function MetaChatPanel() {
  const close = useHeaderPanel((s) => s.close);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const listRef = useRef<HTMLDivElement>(null);

  function send() {
    const text = input.trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };

    const reply: ChatMessage = {
      id: `a-${Date.now()}`,
      role: "assistant",
      text: "Thanks for your message. AI replies will be connected here soon — for now, try Ask Me or search for employees and tickets.",
    };

    setMessages((prev) => [...prev, userMsg, reply]);
    setInput("");

    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    });
  }

  return (
    <HeaderOverlay panel="metaChat" align="end">
      <div data-ui="dialog"
        role="dialog"
        aria-label="HIRAVA Assistant"
        className="mr-2 flex h-[min(32rem,85vh)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
          <Image
            src={metaGif}
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-indigo-200"
            unoptimized
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">HIRAVA Assistant</p>
            <p className="text-xs text-slate-500">Assistant preview</p>
          </div>
          <button data-ui="button"
            type="button"
            onClick={close}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div
          ref={listRef}
          className="flex-1 space-y-3 overflow-y-auto bg-slate-50/80 px-4 py-4"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <p
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-800 shadow-sm"
                }`}
              >
                {m.text}
              </p>
            </div>
          ))}
        </div>

        <form
          className="flex gap-2 border-t border-slate-100 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input data-ui="field"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message…"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <button data-ui="button" data-variant="primary"
            type="submit"
            disabled={!input.trim()}
            className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </HeaderOverlay>
  );
}
