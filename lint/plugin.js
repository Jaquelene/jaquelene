const message = "Decode rows with decodeRows from #main/storage/decode-rows.ts.";

export default {
  meta: { name: "jaquelene" },
  rules: {
    "no-typed-sql": {
      create(context) {
        return {
          TaggedTemplateExpression(node) {
            if (node.typeArguments) context.report({ node, message });
          },
          CallExpression(node) {
            const { callee, typeArguments } = node;
            if (
              typeArguments &&
              callee.type === "MemberExpression" &&
              callee.property.type === "Identifier" &&
              callee.property.name === "unsafe"
            ) {
              context.report({ node, message });
            }
          },
        };
      },
    },
  },
};
