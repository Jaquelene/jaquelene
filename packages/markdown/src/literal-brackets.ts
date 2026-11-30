import { type DelimiterType, type MarkdownConfig, parser } from "@lezer/markdown";

const closingBracket = "]".charCodeAt(0);

function findOpenerType(opener: string) {
  let type: DelimiterType = {};
  const probe: MarkdownConfig = {
    parseInline: [
      {
        name: "OpenerProbe",
        before: "Link",
        parse(context) {
          type = context.getDelimiterAt(0)?.type ?? type;
          return -1;
        },
      },
    ],
  };
  parser.configure(probe).parse(`${opener}]`);
  return type;
}

const linkOpener = findOpenerType("[");
const imageOpener = findOpenerType("![");

export const literalBrackets: MarkdownConfig = {
  parseInline: [
    {
      name: "LiteralBrackets",
      before: "Link",
      parse(context, character, position) {
        const end = position + 1;
        if (character !== closingBracket || context.slice(end, end + 1) === "(") return -1;

        const link = context.findOpeningDelimiter(linkOpener);
        const image = context.findOpeningDelimiter(imageOpener);
        if (link === null || (image !== null && image > link)) return -1;

        for (const element of context.takeContent(link)) context.addElement(element);
        return end;
      },
    },
  ],
};
