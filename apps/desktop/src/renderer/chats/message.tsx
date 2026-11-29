import { memo } from "react";
import type { ChatMessage } from "#bridge/chats.ts";

export const Message = memo(function Message({ message }: { message: ChatMessage }) {
  const { role, status, text, error } = message;

  if (role === "user") {
    return (
      <p className="max-w-[80%] self-end rounded-2xl bg-selected px-3.5 py-2 text-base wrap-anywhere whitespace-pre-wrap">
        {text}
      </p>
    );
  }

  return (
    <div className="grid gap-2">
      {text && <p className="text-base wrap-anywhere whitespace-pre-wrap">{text}</p>}
      {status === "streaming" && !text && <p className="text-muted">Thinking…</p>}
      {status === "stopped" && <p className="text-xs text-muted">Stopped</p>}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
});
