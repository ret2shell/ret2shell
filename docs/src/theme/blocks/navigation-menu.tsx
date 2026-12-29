import Popover from "@widgets/popover";
import type { JSX } from "@solidjs/web";

export default function NavigationMenu(props: { items: () => JSX.Element }) {
  return (
    <div class="flex items-center space-x-1">
      <div class="mr-0 hidden md:flex">
        <div class="flex flex-row space-x-1">{props.items()}</div>
      </div>
      <Popover
        class="btn btn-square ml-0 shrink-0 md:hidden!"
        btnContent={
          <span class="icon-[fluent--chevron-down-20-regular] h-5 w-5" />
        }
        direction="br"
      >
        <div class="card w-56 p-1">
          <div class="flex flex-col space-y-1">{props.items()}</div>
        </div>
      </Popover>
    </div>
  );
}
