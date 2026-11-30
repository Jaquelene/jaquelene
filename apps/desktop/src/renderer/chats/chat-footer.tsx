import type { ReactNode } from "react";

export function ChatFooter({ children }: { children: ReactNode }) {
  return (
    <div data-entrance="composer" className="chat-column pb-6">
      {children}
    </div>
  );
}
