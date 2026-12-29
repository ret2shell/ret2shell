import type { Locale } from "@helpers/i18n";
import { useLocation } from "@helpers/location";
import { themeStore } from "@storage/theme";
import { createMemo } from "solid-js";

export default function AdaptiveImage(props: {
  images: Record<string, string>;
  section: string;
}) {
  const { location } = useLocation();

  const pathArr = createMemo(() =>
    location().pathname.split("/").filter(Boolean),
  );
  const locale = createMemo(() => pathArr()[0] as Locale);

  return (
    <img
      src={
        props.images[`${props.section}-${themeStore.colorScheme}-${locale()}`]
      }
      class="w-full max-w-5xl rounded-lg object-cover shadow-lg"
    />
  );
}
