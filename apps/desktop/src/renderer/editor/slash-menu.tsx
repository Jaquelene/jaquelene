import Heading01Icon from "@hugeicons-pro/core-stroke-rounded/Heading01Icon";
import Heading02Icon from "@hugeicons-pro/core-stroke-rounded/Heading02Icon";
import Heading03Icon from "@hugeicons-pro/core-stroke-rounded/Heading03Icon";
import LeftToRightListBulletIcon from "@hugeicons-pro/core-stroke-rounded/LeftToRightListBulletIcon";
import LeftToRightListNumberIcon from "@hugeicons-pro/core-stroke-rounded/LeftToRightListNumberIcon";
import Link01Icon from "@hugeicons-pro/core-stroke-rounded/Link01Icon";
import MinusSignIcon from "@hugeicons-pro/core-stroke-rounded/MinusSignIcon";
import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import QuoteDownIcon from "@hugeicons-pro/core-stroke-rounded/QuoteDownIcon";
import SourceCodeIcon from "@hugeicons-pro/core-stroke-rounded/SourceCodeIcon";
import Table01Icon from "@hugeicons-pro/core-stroke-rounded/Table01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { type Insertion, insertMarkup, type Trigger } from "@jaquelene/markdown/editor";
import { TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { noteLinkOpener } from "#renderer/notes/note-link-menu.tsx";
import { search } from "#renderer/search.ts";

export const slashOpener = "/";

interface SlashCommand {
  label: string;
  keywords: readonly string[];
  detail: string;
  icon: IconSvgElement;
  insertion: Insertion;
}

function createLineCommand(
  label: string,
  keywords: readonly string[],
  detail: string,
  icon: IconSvgElement,
): SlashCommand {
  return { label, keywords, detail, icon, insertion: insertMarkup("line", `${detail} `) };
}

const commandGroups: readonly { label: string; commands: readonly SlashCommand[] }[] = [
  {
    label: "Headings",
    commands: [
      createLineCommand("Heading 1", ["h1", "title"], "#", Heading01Icon),
      createLineCommand("Heading 2", ["h2", "subtitle"], "##", Heading02Icon),
      createLineCommand("Heading 3", ["h3"], "###", Heading03Icon),
    ],
  },
  {
    label: "Lists",
    commands: [
      createLineCommand("Bulleted list", ["ul", "unordered"], "-", LeftToRightListBulletIcon),
      createLineCommand("Numbered list", ["ol", "ordered"], "1.", LeftToRightListNumberIcon),
    ],
  },
  {
    label: "Blocks",
    commands: [
      createLineCommand("Quote", ["blockquote"], ">", QuoteDownIcon),
      {
        label: "Code block",
        keywords: ["fence", "snippet"],
        detail: "```",
        icon: SourceCodeIcon,
        insertion: insertMarkup("line", "```\n", "\n```"),
      },
      {
        label: "Table",
        keywords: ["grid", "columns"],
        detail: "| |",
        icon: Table01Icon,
        insertion: insertMarkup("paragraph", "| ", " |  |\n| --- | --- |\n|  |  |"),
      },
      {
        label: "Divider",
        keywords: ["rule", "hr", "separator"],
        detail: "---",
        icon: MinusSignIcon,
        insertion: insertMarkup("paragraph", "---\n"),
      },
    ],
  },
  {
    label: "Links",
    commands: [
      {
        label: "Note",
        keywords: ["link", "mention"],
        detail: noteLinkOpener,
        icon: Note01Icon,
        insertion: insertMarkup("inline", noteLinkOpener),
      },
      {
        label: "Web link",
        keywords: ["url"],
        detail: "[]()",
        icon: Link01Icon,
        insertion: insertMarkup("inline", "[", "]()"),
      },
    ],
  },
];

export function SlashMenu({ trigger }: { trigger: Trigger }) {
  const groups = commandGroups.map(({ label, commands }) => ({
    label,
    choices: search(commands, trigger.query).map((command) => ({
      id: command.label,
      label: command.label,
      detail: command.detail,
      icon: <HugeiconsIcon icon={command.icon} />,
      choose: () => trigger.replace(command.insertion),
    })),
  }));

  return <TriggerMenu trigger={trigger} groups={groups} />;
}
