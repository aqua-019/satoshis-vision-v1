/** The part of a page that stands under its picture and comes after it. Node and Mine share it. */
import * as React from "react";

type Props = { id: string; children: React.ReactNode };

/**
 * Its text is in the static file. As long as its script is not there React leaves the text as it is, and if the script never
 * comes the text stays, too: its buttons do nothing then, and what they would have opened stands open (`.bare` in page.css).
 * Whoever comes from another page has no such text yet, so there the site says that the page did not load.
 */
export class Late extends React.Component<Props, { failed?: { with: unknown } }> {
  override state: { failed?: { with: unknown } } = {};
  private text = typeof document === "undefined" ? "" : document.querySelector(`[data-v7-page="${this.props.id}"] > .wrap`)?.innerHTML;

  static getDerivedStateFromError(e: unknown) { return { failed: { with: e } }; }

  override render() {
    const { failed } = this.state;
    if (failed && !this.text) throw failed.with;
    return failed
      ? <div className="wrap bare" dangerouslySetInnerHTML={{ __html: this.text! }} />
      : <React.Suspense fallback={<p className="wrap low">loading sections…</p>}>{this.props.children}</React.Suspense>;
  }
}
