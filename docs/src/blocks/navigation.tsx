import { useLocation } from "@helpers/location";
import clsx from "clsx";

export default function () {
  const { location } = useLocation();
  const pathArr = () =>
    location()
      .pathname.split("/")
      .filter((segment) => segment.length > 0);
  const locale = () => (pathArr()[0] === "en-us" ? "en-us" : "zh-cn");
  const subscope = () => pathArr()[2];

  const routes = {
    manual: {
      "en-us": "Manual",
      "zh-cn": "用户手册",
    },
    devops: {
      "en-us": "DevOps",
      "zh-cn": "运维指南",
    },
    decoded: {
      "en-us": "Decoded",
      "zh-cn": "技术细节",
    },
    documentation: {
      "en-us": "Documentation",
      "zh-cn": "代码文档",
    },
    references: {
      "en-us": "References",
      "zh-cn": "API 参考",
    },
  };

  const constructionTip = {
    "en-us": "Doc WIP",
    "zh-cn": "文档建设中",
  };

  return (
    <>
      {Object.entries(routes).map(([key, names]) => (
        <a
          href={`/${locale()}/ret2shell/${key}`}
          class={clsx("btn px-4", subscope() === key && "bg-layer-content/15")}
        >
          {names[locale()]}
        </a>
      ))}
      <a
        class="btn btn-square"
        href="https://github.com/ret2shell"
        target="_blank"
        rel="noopener"
        title="GitHub Organization"
      >
        <span class="icon-[simple-icons--github] h-5 w-5"></span>
      </a>
      <div class="btn warning-bar px-4 font-bold">
        {constructionTip[locale()]}
      </div>
    </>
  );
}
