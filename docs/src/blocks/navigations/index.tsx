import NavigationMenu from "@blocks/navigation-menu";
import Ret2Shell from "../navigation";

export default function Navigation() {
  return <NavigationMenu items={() => <Ret2Shell />} />;
}
