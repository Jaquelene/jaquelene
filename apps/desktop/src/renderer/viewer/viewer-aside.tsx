import { ResizeHandle } from "@jaquelene/ui/resize-handle";
import { Theater } from "@jaquelene/ui/theater";
import { Schema } from "effect";
import { type ReactNode, useId, useRef } from "react";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

function definePaneWidth(key: string, min: number, defaultValue: number) {
  return { min, defaultValue, preference: createPreference(key, Schema.Number, defaultValue) };
}

const panes = {
  details: {
    label: "Details",
    className: "overflow-y-auto wrap-anywhere",
    ...definePaneWidth("viewer.detailsWidth", 224, 248),
  },
  assistant: {
    label: "Assistant",
    className: "surface-panel overflow-hidden rounded-xl",
    ...definePaneWidth("viewer.assistantWidth", 320, 384),
  },
};

const maxWidth = 640;
const stageMinWidth = 320;
const bodyGap = 8;

interface Props {
  pane: keyof typeof panes;
  availableWidth: number;
  children: ReactNode;
}

export function ViewerAside({ pane, availableWidth, children }: Props) {
  const paneId = useId();
  const container = useRef<HTMLDivElement>(null);
  const { label, min, defaultValue, className, preference } = panes[pane];
  const [savedWidth, setWidth] = usePreference(preference);
  const max = availableWidth
    ? Math.max(min, Math.min(maxWidth, Math.floor(availableWidth - stageMinWidth - bodyGap)))
    : maxWidth;
  const width = Math.round(Math.min(max, Math.max(min, savedWidth)));

  return (
    <div
      ref={container}
      style={{ width }}
      className="relative flex shrink-0 flex-col data-resizing:cursor-col-resize"
    >
      <Theater.Aside id={paneId} aria-label={label} className={`flex-1 ${className}`}>
        {children}
      </Theater.Aside>
      <ResizeHandle
        label={`Resize ${label.toLowerCase()}`}
        controls={paneId}
        edge="left"
        target={container}
        property="width"
        value={width}
        min={min}
        max={max}
        defaultValue={defaultValue}
        onChange={setWidth}
      />
    </div>
  );
}
