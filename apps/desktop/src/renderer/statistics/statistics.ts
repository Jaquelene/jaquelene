import { Duration } from "effect";
import type { ChatStatistics } from "#bridge/statistics.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

export interface Statistic {
  readonly label: string;
  readonly format: (statistics: ChatStatistics) => string;
}

const minute = Duration.toMillis("1 minute");
const hour = Duration.toMillis("1 hour");
const hourFormat = new Intl.NumberFormat("en", { style: "unit", unit: "hour" });
const minuteFormat = new Intl.NumberFormat("en", { style: "unit", unit: "minute" });
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function formatDuration(millis: number) {
  const hours = Math.floor(millis / hour);
  const minutes = minuteFormat.format(Math.floor((millis % hour) / minute));
  return hours === 0 ? minutes : `${hourFormat.format(hours)} ${minutes}`;
}

function formatDate(time: number | null) {
  return time === null ? "–" : dateFormat.format(time);
}

function formatAverageWords({ messages, words }: ChatStatistics["assistant"]) {
  return messages === 0 ? "–" : `${formatCount(Math.round(words / messages))} words`;
}

const timePlayed: Statistic = {
  label: "Time played",
  format: ({ playTime }) => formatDuration(playTime),
};
const sessions: Statistic = { label: "Sessions", format: ({ sessions }) => formatCount(sessions) };
const yourMessages: Statistic = {
  label: "Your messages",
  format: ({ user }) => formatCount(user.messages),
};
const replies: Statistic = {
  label: "Replies",
  format: ({ assistant }) => formatCount(assistant.messages),
};

export const headlineStatistics = [timePlayed, sessions, yourMessages, replies];

export const statisticSections: ReadonlyArray<{
  readonly title: string;
  readonly statistics: readonly Statistic[];
}> = [
  {
    title: "Play",
    statistics: [
      timePlayed,
      sessions,
      { label: "Days played", format: ({ daysPlayed }) => formatCount(daysPlayed) },
      { label: "First played", format: ({ firstPlayed }) => formatDate(firstPlayed) },
      { label: "Last played", format: ({ lastPlayed }) => formatDate(lastPlayed) },
    ],
  },
  {
    title: "Writing",
    statistics: [
      yourMessages,
      { label: "Your words", format: ({ user }) => formatCount(user.words) },
      replies,
      { label: "Reply words", format: ({ assistant }) => formatCount(assistant.words) },
      { label: "Average reply", format: ({ assistant }) => formatAverageWords(assistant) },
    ],
  },
  {
    title: "Revisions",
    statistics: [
      { label: "Edits", format: ({ edits }) => formatCount(edits) },
      { label: "Regenerations", format: ({ regenerations }) => formatCount(regenerations) },
      { label: "Deletions", format: ({ deletions }) => formatCount(deletions) },
    ],
  },
];
