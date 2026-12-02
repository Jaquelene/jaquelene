import { Schema } from "effect";
import { useDeferredValue } from "react";
import { replaceDocumentLinks } from "#bridge/documents.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { documents, type OpenDocument } from "#renderer/documents/documents.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";

const openPreference = createPreference("document.panel.statistics", Schema.Boolean, true);
const charactersPerToken = 4;
const word = /[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu;
const countFormat = new Intl.NumberFormat("en");

function formatEstimate(characterCount: number) {
  if (characterCount === 0) return "0";
  return `~${formatTokens(Math.ceil(characterCount / charactersPerToken))}`;
}

export function DocumentDetails({ openDocument }: { openDocument: OpenDocument }) {
  const { text } = useDeferredValue(useStore(openDocument));
  const namedText = replaceDocumentLinks(text, useStore(documents) ?? []).trim();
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
