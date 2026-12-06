import { matchPath } from "react-router";

/** The routes that show the planner. */
export const PLANNER_ROUTES = ["/", "/planner", "/b/:payload"];

export function isPlannerPath(pathname: string): boolean {
  return PLANNER_ROUTES.some((route) => matchPath(route, pathname) !== null);
}
