import { Schema } from "effect";
import { useDeferredValue } from "react";
import { replaceEntryLinks } from "#bridge/entries.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { entries, type OpenEntry } from "#renderer/entries/entries.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";

const openPreference = createPreference("entry.panel.statistics", Schema.Boolean, true);
const charactersPerToken = 4;
const word = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;
const countFormat = new Intl.NumberFormat("en");

function formatEstimate(characterCount: number) {
  if (characterCount === 0) return "0";
  return `~${formatTokens(Math.ceil(characterCount / charactersPerToken))}`;
}

export function EntryDetails({ openEntry }: { openEntry: OpenEntry }) {
  const { text } = useDeferredValue(useStore(openEntry));
  const namedText = replaceEntryLinks(text, useStore(entries) ?? []).trim();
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
