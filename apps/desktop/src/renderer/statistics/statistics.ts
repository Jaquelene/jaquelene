import { Duration } from "effect";
import type { ChatStatistics, OverallStatistics } from "#bridge/statistics.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

interface Statistic<Values> {
  readonly label: string;
  readonly format: (values: Values) => string;
}

export interface StatisticSection<Values> {
  readonly title: string;
  readonly statistics: ReadonlyArray<Statistic<Values>>;
}

export const overallStatistics = createLiveValue((backend) => backend.WatchOverallStatistics());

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

function count<Values>(label: string, select: (values: Values) => number): Statistic<Values> {
  return { label, format: (values) => formatCount(select(values)) };
}

function within<Key extends keyof OverallStatistics>(
  key: Key,
  { label, format }: Statistic<OverallStatistics[Key]>,
  relabel = label,
): Statistic<OverallStatistics> {
  return { label: relabel, format: (values) => format(values[key]) };
}

export const timePlayed: Statistic<ChatStatistics> = {
  label: "Time played",
  format: ({ playTime }) => formatDuration(playTime),
};
const sessions = count<ChatStatistics>("Sessions", ({ sessions }) => sessions);
const daysPlayed = count<ChatStatistics>("Days played", ({ daysPlayed }) => daysPlayed);
const firstPlayed: Statistic<ChatStatistics> = {
  label: "First played",
  format: ({ firstPlayed }) => formatDate(firstPlayed),
};
const yourMessages = count<ChatStatistics>("Your messages", ({ user }) => user.messages);
const yourWords = count<ChatStatistics>("Your words", ({ user }) => user.words);
const replies = count<ChatStatistics>("Replies", ({ assistant }) => assistant.messages);
const replyWords = count<ChatStatistics>("Reply words", ({ assistant }) => assistant.words);

export const headlineStatistics = [timePlayed, sessions, yourMessages, replies];

export const chatStatisticSections: ReadonlyArray<StatisticSection<ChatStatistics>> = [
  {
    title: "Play",
    statistics: [
      timePlayed,
      sessions,
      daysPlayed,
      firstPlayed,
      { label: "Last played", format: ({ lastPlayed }) => formatDate(lastPlayed) },
    ],
  },
  {
    title: "Writing",
    statistics: [
      yourMessages,
      yourWords,
      replies,
      replyWords,
      { label: "Average reply", format: ({ assistant }) => formatAverageWords(assistant) },
    ],
  },
  {
    title: "Revisions",
    statistics: [
      count("Edits", ({ edits }) => edits),
      count("Regenerations", ({ regenerations }) => regenerations),
      count("Deletions", ({ deletions }) => deletions),
    ],
  },
];

export const overallStatisticSections: ReadonlyArray<StatisticSection<OverallStatistics>> = [
  {
    title: "Campaigns",
    statistics: [
      count("Campaigns", ({ campaigns }) => campaigns.chats),
      within("campaigns", timePlayed),
      within("campaigns", sessions),
      within("campaigns", daysPlayed),
      within("campaigns", firstPlayed),
    ],
  },
  {
    title: "Campaign writing",
    statistics: [
      within("campaigns", yourMessages),
      within("campaigns", yourWords),
      within("campaigns", replies),
      within("campaigns", replyWords),
    ],
  },
  {
    title: "Assistant",
    statistics: [
      count("Conversations", ({ assistantChats }) => assistantChats.chats),
      within("assistantChats", timePlayed, "Time spent"),
      within("assistantChats", yourMessages),
      within("assistantChats", replies),
    ],
  },
  {
    title: "Assistant tools",
    statistics: [
      count("Tool calls", ({ tools }) => tools.calls),
      count("Failed", ({ tools }) => tools.failed),
      count("Declined or blocked", ({ tools }) => tools.declined),
      count("Documents edited", ({ tools }) => tools.documentsEdited),
      count("Documents created", ({ tools }) => tools.documentsCreated),
      count("Lines added", ({ tools }) => tools.linesAdded),
      count("Lines removed", ({ tools }) => tools.linesRemoved),
    ],
  },
];
