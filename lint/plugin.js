export default {
  meta: { name: "jaquelene" },
  rules: {
    "no-typed-sql": {
      create(context) {
        return {
          TaggedTemplateExpression(node) {
            if (node.tag.type !== "Identifier" || node.tag.name !== "sql" || !node.typeArguments) {
              return;
            }
            context.report({
              node,
              message: "Decode rows with decodeRows from #main/storage/decode-rows.ts.",
            });
          },
        };
      },
    },
  },
};
