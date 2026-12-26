/**
 * Terms: a safe that stands open and has nothing in it, what we know about you, and fourteen clauses.
 * Ported from #terms in docs/v7-mockups/pages/src/about. Nothing on this page is live.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { lazyWithRetry } from "@/nav/usePrefetch";
import { Stage } from "@/stage";

import.meta.glob("./stills/index.ts", { eager: true });

/** Clause 13: it changes with the clauses, and with nothing else. */
const DAY = "25 December 2026";

const ASK = [
  "Name", "Address", "Date of birth", "Nationality", "Passport", "Photo of you", "Proof of address", "Fingerprint", "Phone number",
  "Email", "Where your money is from", "Account", "Password", "Balance", "Private key", "What you read", "What you looked up", "Where you came from",
];

const Clauses = lazyWithRetry("clauses", () => import("./clauses"));

/**
 * The clauses are most of this page, and its static file has them. Whoever lands here keeps them as
 * they stand there. Only for a reader who comes from another page are they fetched, and if that fails
 * the page is loaded anew, with the clauses in it.
 */
function Fourteen() {
  const [here] = React.useState(() => (typeof document === "undefined" ? "" : document.getElementById("clauses")?.innerHTML));
  return here ? <ol id="clauses" className="cls" dangerouslySetInnerHTML={{ __html: here }} /> : <Clauses />;
}

export default function Terms() {
  return (
    <>
      <Stage id="terms" scene={() => import("./scene")}>
        <div className="crumb" />
        <h1 id="page-title" className="t">The safe <em>is empty.</em></h1>
        <p className="lede">We hold no money, no names and no logs. So there is nothing to freeze, to leak or to hand over.</p>
        <div className="dock"><span className="chip on">Fourteen clauses, in plain words ↓</span></div>
      </Stage>
      <div className="wrap">
        <section className="b">
          <div className="sh">
            <h2 className="t">What we know <em>about you</em></h2>
            <b className="zero">0 of {ASK.length}</b>
          </div>
          {/* read as bare text, a list under that heading would say the opposite */}
          <p className="sr-only">We know none of these things about you:</p>
          <ul className="none18">{ASK.map((what) => <li key={what}><i />{what}</li>)}</ul>
        </section>
        <section className="b">
          <div className="sh" data-terms-section="intro">
            <div>
              <h2 className="t">The clauses</h2>
              <p>The plain words are there to help. The full clause is the one that counts.</p>
            </div>
            <span className="src">Effective {DAY} · last updated {DAY}</span>
          </div>
          <React.Suspense fallback={<p className="mut">loading clauses…</p>}><Fourteen /></React.Suspense>
        </section>
      </div>
    </>
  );
}
