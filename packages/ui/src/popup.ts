import { cn } from "cn";

export const popupMotion =
  "transition-[opacity,scale] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

export const positionerProps = {
  className: "window-no-drag",
  "data-popup": "",
  collisionPadding: 8,
};

export const popupSurface = cn(
  popupMotion,
  "surface-overlay outer-rounded-xl origin-(--transform-origin) duration-100 outline-none",
);

export const menuSurface = cn(popupSurface, "min-w-44 p-1");

export const popupItem =
  "list-option inner-rounded-1 flex h-8 items-center gap-2.5 px-2.5 outline-none [&_svg]:size-4 [&_svg]:shrink-0";

export const itemDetail = "ml-auto max-w-2/5 shrink-0 truncate pl-4 text-muted";

export const popupNote = "flex h-8 items-center px-2.5 text-muted";

export const popupGroupLabel = "flex h-7 items-center px-2.5 text-muted";
