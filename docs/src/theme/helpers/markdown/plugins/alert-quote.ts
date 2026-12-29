import type { Root } from "mdast";
import { visit } from "unist-util-visit";

const colors = new Map([
  ["INFO", "blue"],
  ["NOTE", "blue"],
  ["SUCCESS", "green"],
  ["TIP", "green"],
  ["DEBUG", "magenta"],
  ["IMPORTANT", "magenta"],
  ["WARN", "yellow"],
  ["WARNING", "yellow"],
  ["ERROR", "red"],
  ["DANGER", "red"],
  ["CAUTION", "red"],
]);

export function remarkAlertQuote() {
  return (tree: Root) => {
    visit(tree, "blockquote", (node) => {
      const paragraph = node.children[0];
      if (paragraph?.type !== "paragraph") return;
      const text = paragraph.children[0];
      if (text?.type !== "text") return;

      const match = /^\[!([A-Z]+)\][ \t]*([^\r\n]*)/.exec(text.value);
      if (!match) return;
      const [, identifier, title] = match;
      const color = colors.get(identifier);
      if (!color) return;

      text.value = text.value.slice(match[0].length).trimStart();
      if (!text.value) paragraph.children.shift();
      if (!paragraph.children.length) node.children.shift();
      if (title) {
        node.children.unshift({
          type: "paragraph",
          children: [{ type: "text", value: title }],
        });
      }

      node.data = {
        ...node.data,
        hProperties: {
          className: ["markdown-alert", `markdown-alert-${color}`],
          ...(title && { dataAlertTitle: title }),
        },
      };
    });
  };
}
