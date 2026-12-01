import { Schema } from "effect";
import { useDeferredValue } from "react";
import { replaceNoteLinks } from "#bridge/notes.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { notes, type OpenNote } from "#renderer/notes/notes.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";

const openPreference = createPreference("note.panel.statistics", Schema.Boolean, true);
const charactersPerToken = 4;
const word = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;
const countFormat = new Intl.NumberFormat("en");

function formatEstimate(characterCount: number) {
  if (characterCount === 0) return "0";
  return `About ${formatTokens(Math.ceil(characterCount / charactersPerToken))}`;
}

export function NoteDetails({ openNote }: { openNote: OpenNote }) {
  const { text } = useDeferredValue(useStore(openNote));
  const namedText = replaceNoteLinks(text, useStore(notes) ?? []).trim();
  const wordCount = namedText.match(word)?.length ?? 0;

  return (
    <PanelCard title="Statistics" openPreference={openPreference}>
      <dl className="grid gap-2">
        <PanelRow label="Words">{countFormat.format(wordCount)}</PanelRow>
        <PanelRow label="Characters">{countFormat.format(namedText.length)}</PanelRow>
        <PanelRow label="Tokens">{formatEstimate(namedText.length)}</PanelRow>
      </dl>
    </PanelCard>
  );
}
