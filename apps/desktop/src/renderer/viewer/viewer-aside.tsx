import { ResizeHandle } from "@jaquelene/ui/resize-handle";
import { Theater } from "@jaquelene/ui/theater";
import { Schema } from "effect";
import { type CSSProperties, type ReactNode, useRef } from "react";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { useElementWidth } from "#renderer/use-element-width.ts";

const panes = {
  details: {
    label: "Details",
    min: 224,
    default: 248,
    className: "overflow-y-auto",
  },
  assistant: {
    label: "Assistant",
    min: 320,
    default: 384,
    className: "surface-panel overflow-hidden rounded-xl",
  },
};

type Pane = keyof typeof panes;

const widthPreferences = {
  details: createPreference("viewer.detailsWidth", Schema.Number, panes.details.default),
  assistant: createPreference("viewer.assistantWidth", Schema.Number, panes.assistant.default),
};

const widthProperty = "--viewer-aside-width";
const maxWidth = 640;
const stageMinWidth = 320;
const gap = 8;

export function ViewerBody({ children }: { children: (availableWidth: number) => ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  const width = useElementWidth(body);

  return <Theater.Body ref={body}>{children(width)}</Theater.Body>;
}

interface Props {
  pane: Pane;
  availableWidth: number;
  children: ReactNode;
}

export function ViewerAside({ pane, availableWidth, children }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const settings = panes[pane];
  const [savedWidth, setWidth] = usePreference(widthPreferences[pane]);
  const max = Math.max(
    settings.min,
    availableWidth === 0
      ? maxWidth
      : Math.min(maxWidth, Math.floor(availableWidth - stageMinWidth - gap)),
  );
  const width = Math.round(Math.min(max, Math.max(settings.min, savedWidth)));
  const style: CSSProperties & Record<typeof widthProperty, string> = {
    [widthProperty]: `${width}px`,
  };

  return (
    <div
      ref={container}
      style={style}
      className="relative flex w-(--viewer-aside-width) shrink-0 flex-col data-resizing:cursor-col-resize"
    >
      <Theater.Aside aria-label={settings.label} className={`flex-1 ${settings.className}`}>
        {children}
      </Theater.Aside>
      <ResizeHandle
        label={`Resize ${settings.label.toLowerCase()}`}
        edge="left"
        target={container}
        property={widthProperty}
        value={width}
        min={settings.min}
        max={max}
        defaultValue={settings.default}
        onChange={setWidth}
      />
    </div>
  );
}
