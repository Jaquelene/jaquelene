import { createContext, type ReactNode, use } from "react";

export type RenderCodeAction = (code: string) => ReactNode;

export const RenderCodeActionContext = createContext<RenderCodeAction | undefined>(undefined);

export function CodeBlock({ code }: { code: string }) {
  const renderAction = use(RenderCodeActionContext);
  return (
    <pre>
      {renderAction && code.trim() !== "" && <span data-code-action="">{renderAction(code)}</span>}
      <code>{code}</code>
    </pre>
  );
}
