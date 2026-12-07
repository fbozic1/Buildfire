import { Component, type ReactNode } from "react";
import { Link } from "react-router";
import { usePlanner } from "../features/planner/PlannerContext";

function Fallback() {
  const { dispatch } = usePlanner();
  return (
    <section>
      <h1>Something went wrong</h1>
      <p role="alert">This page hit an unexpected error.</p>
      <p><Link to="/planner" onClick={() => dispatch({ type: "reset" })}>Back to planner</Link></p>
    </section>
  );
}

/**
 * Shows a short message in place of a page that throws while rendering, so the header stays. The failure clears when
 * `resetKey` changes (the router's location key). It is not a React `key`: the planner's address is rewritten with
 * replace navigations while a build is edited, and those must not remount a healthy page.
 */
export class RouteErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean }> {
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
