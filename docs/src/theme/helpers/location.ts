import { createSignal, onSettled } from "solid-js";

/**
 * useLocation - SolidJS hook to monitor and interact with window.location
 * Returns:
 *   - location: a reactive object with the current window.location properties
 */
export function useLocation() {
  const [location, setLocation] = createSignal({
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    href: window.location.href,
  });

  const updateLocation = () => {
    setLocation({
      pathname: window.location.pathname,
      search: window.location.search,
      hash: window.location.hash,
      href: window.location.href,
    });
  };

  onSettled(() => {
    window.addEventListener("popstate", updateLocation);
    window.addEventListener("hashchange", updateLocation);
    return () => {
      window.removeEventListener("popstate", updateLocation);
      window.removeEventListener("hashchange", updateLocation);
    };
  });

  return {
    location,
  };
}
