import { Component, type ReactNode } from "react";
import { useLocation } from "react-router";

/** The route boundary's message, without the planner: the providers are gone when this shows. */
function Fallback() {
  return (
    <main>
      <section>
        <h1>Something went wrong</h1>
        <p role="alert">This page hit an unexpected error.</p>
        <p><a href="#/planner">Back to planner</a></p>
      </section>
    </main>
  );
}

class Boundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    console.error("Page failed:", error);
  }

  componentDidUpdate(previous: { resetKey: string }): void {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render(): ReactNode {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}

/**
 * Shows a short message in place of the whole app when something above the route's boundary throws while rendering,
 * such as the engine in PlannerProvider on a damaged link; without it the page would go blank. The failure clears
 * when the address changes, and the providers then start anew, so the message's link opens an empty planner.
 * The address is a reset key, not a React `key`, so the planner's address writes never remount a healthy app (ruling
 * R-P1). It holds the path as well as the location key: a pasted link and a plain link's entry both come from the
 * browser, without router state, so both have the key "default".
 */
export function AppErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname, search, key } = useLocation();
  return <Boundary resetKey={`${pathname}${search} ${key}`}>{children}</Boundary>;
}
