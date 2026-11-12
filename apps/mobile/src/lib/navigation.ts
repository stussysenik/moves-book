import { router } from "expo-router";

/**
 * Close a pushed or modal route. A cold deep link has no history, so `back()`
 * alone would leave the user on a dead screen; fall back to the owning tab.
 */
export function dismiss(fallback: "/" | "/moves" | "/book" | "/battle" = "/") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
