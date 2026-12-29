export interface DocEntry {
  key: string;
  frontmatter?: Record<string, unknown>;
}

export interface DocTreeItem {
  id: string;
  title: string;
  href?: string;
  children?: DocTreeItem[];
}

const normalizeBaseRoute = (route: string) => route.replace(/\/+$/, "");

const formatTitle = (value: string) =>
  value.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();

const ensureFolder = (
  map: Map<string, DocTreeItem>,
  root: DocTreeItem[],
  path: string,
) => {
  const existing = map.get(path);
  if (existing) return existing;
  const node: DocTreeItem = {
    id: path,
    title: formatTitle(path.split("/").pop() || ""),
    children: [],
  };
  map.set(path, node);
  if (path.includes("/")) {
    const parentPath = path.split("/").slice(0, -1).join("/");
    const parent = ensureFolder(map, root, parentPath);
    parent.children = parent.children ?? [];
    parent.children.push(node);
  } else {
    root.push(node);
  }
  return node;
};

const sortTree = (nodes: DocTreeItem[]) => {
  nodes.sort((a, b) => {
    if (a.id === "index") return -1;
    if (b.id === "index") return 1;
    return a.id.localeCompare(b.id, "en", { numeric: true });
  });
  nodes.forEach((node) => {
    if (node.children?.length) sortTree(node.children);
  });
};

export const buildDocTree = (
  entries: DocEntry[],
  baseRoute: string,
): DocTreeItem[] => {
  const root: DocTreeItem[] = [];
  const map = new Map<string, DocTreeItem>();
  const base = normalizeBaseRoute(baseRoute);

  const toHref = (parts: string[]) =>
    parts.length === 0 ? base : `${base}/${parts.join("/")}`;

  for (const entry of entries) {
    const raw = entry.key.replace(/^\.\/[_-]contents\//, "");
    if (!raw.endsWith(".md") && !raw.endsWith(".mdx")) continue;
    const withoutExt = raw.replace(/\.mdx?$/, "");
    const segments = withoutExt.split("/").filter(Boolean);
    const filename = segments[segments.length - 1] || "index";
    const isIndex = filename === "index";
    const titleFromFrontmatter =
      typeof entry.frontmatter?.title === "string"
        ? (entry.frontmatter?.title as string)
        : undefined;

    if (segments.length === 1 && isIndex) {
      root.push({
        id: "index",
        title: titleFromFrontmatter ?? "Index",
        href: toHref([]),
      });
      continue;
    }

    if (isIndex) {
      const folderPath = segments.slice(0, -1).join("/");
      const folderNode = ensureFolder(map, root, folderPath);
      folderNode.title = titleFromFrontmatter ?? folderNode.title;
      folderNode.href = toHref(folderPath.split("/"));
      continue;
    }

    const folderPath = segments.slice(0, -1).join("/");
    const parent = folderPath ? ensureFolder(map, root, folderPath) : null;
    const node: DocTreeItem = {
      id: segments.join("/"),
      title: titleFromFrontmatter ?? formatTitle(filename),
      href: toHref(segments),
    };
    if (parent) {
      parent.children = parent.children ?? [];
      parent.children.push(node);
    } else {
      root.push(node);
    }
  }

  sortTree(root);
  return root;
};
