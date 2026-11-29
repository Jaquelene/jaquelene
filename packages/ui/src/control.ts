import { cn } from "cn";

export const quietControl =
  "interactive text-muted engaged:text-foreground selected:text-foreground";

export const iconControl = cn(
  quietControl,
  "grid size-7 shrink-0 place-items-center rounded-full [&_svg]:size-4",
);
