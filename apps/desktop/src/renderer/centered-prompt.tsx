import type { ReactNode } from "react";

interface Props {
  title: string;
  description: ReactNode;
  children: ReactNode;
}

export function CenteredPrompt({ title, description, children }: Props) {
  return (
    <div className="grid h-full place-content-center justify-items-center gap-4">
      <div className="grid justify-items-center gap-0.5 text-center">
        <h2 className="font-medium">{title}</h2>
        <p className="text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}
