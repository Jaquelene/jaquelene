import { cn } from "cn";
import { quietControl } from "#ui/quiet-control.ts";

export const iconControl = cn(
  quietControl,
  "grid size-7 shrink-0 place-items-center rounded-full [&_svg]:size-4",
);
