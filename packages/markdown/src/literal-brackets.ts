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
  defineNodes: ["LiteralBrackets"],
  parseInline: [
    {
      name: "LiteralBrackets",
      before: "Link",
      parse(context, character, position) {
        const end = position + 1;
        if (character !== closingBracket || context.slice(end, end + 1) === "(") return -1;

        const linkIndex = context.findOpeningDelimiter(linkOpener) ?? -1;
        const imageIndex = context.findOpeningDelimiter(imageOpener) ?? -1;
        const opener = linkIndex > imageIndex && context.getDelimiterAt(linkIndex);
        if (!opener) return -1;

        const content = context.takeContent(linkIndex);
        return context.addElement(context.elt("LiteralBrackets", opener.from, end, content));
      },
    },
  ],
};
