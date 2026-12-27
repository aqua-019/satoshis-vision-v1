/**
 * pages/TreePage.tsx — the Tree (/future/tree): Monero's git history as one growing tree, and under it the same record as text.
 * This is the page as everybody gets it first, whole in its static file: a still of the tree, the key, and the days, years,
 * limbs and roots with their sources. src/tree/app.ts then adds what one can do here, and the tree itself where the browser can
 * draw it. All figures and names are from one file, public/tree/record.json.
 */

import * as React from "react";
import { useLocation, useNavigationType } from "react-router-dom";

import { useReducedMotion } from "@/design/useReducedMotion";
import { PageShell } from "@/layout/PageShell";
import type { App } from "@/tree/app";
import { keyRows } from "@/tree/key";
import { toPlace } from "@/tree/place";
import { standing, type Words } from "@/tree/slots";
import { still } from "@/tree/still";
import { dateText, parseTime } from "@/tree/time";
import "@/tree/tree.css";

/** A place for words from the record. In the static file they stand in it. For a reader who comes from another page of the
    site the app puts them in, and until then `wait` stands there. React leaves the inside alone either way. */
function Slot({ name, as: Tag = "div", wait = "", ...more }: { name: keyof Words; as?: "div" | "span" | "dl" | "p"; wait?: string; className?: string }) {
  return <Tag {...more} data-slot={name} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: standing[name] ?? wait }} />;
}
const Table = ({ name }: { name: keyof Words }) => <Slot name={name} wait='<p class="t-wait">Reading the record…</p>' />;

export function TreePage() {
  const { hash, key } = useLocation();
  React.useLayoutEffect(() => toPlace(hash), [hash, key]);
  // Back from another page: the words are here still, and with the layout of all parts the reader stands where they read.
  const [back] = React.useState(useNavigationType() === "POP" && typeof window !== "undefined" && !!standing.days);

  const stage = React.useRef<HTMLElement>(null), app = React.useRef<App | null>(null);
  React.useEffect(() => {
    let left = false;
    // Without the app the page keeps its still and its words.
    import("@/tree/app").then(({ start }) => { if (!left && stage.current) app.current = start(stage.current); }, () => {});
    return () => { left = true; app.current?.stop(); };
  }, []);
  const reduced = useReducedMotion();
  React.useEffect(() => { if (reduced) app.current?.rest(); }, [reduced]);

  return (
    <PageShell width="wide" className="tree">
      <section ref={stage} id="tree" className="t-stage" aria-labelledby="page-title">
        <picture>
          <source media="(max-aspect-ratio: 2/3)" srcSet={still.tall} width={780} height={1386} />
          <img
            className="t-still" src={still.wide} width={2400} height={1014} {...{ fetchpriority: "high" }}
            alt="The Monero tree: an amber trunk with a green crown, blue motes of chat in orbits round its tip, and roots that spread below the ground."
          />
        </picture>
        <div className="t-head">
          <h1 id="page-title">The Monero tree</h1>
          <p className="t-lede">
            <Slot as="span" name="years" wait="The years" /> of Monero, grown from its own git history. Height is time. Every
            repository is a limb, every year lays a sheath of fibres, every merge leaves a knot. The dotted lines are room for the
            three years ahead.
          </p>
          <Slot name="now" />
          <p className="t-caption">The picture is of {dateText(parseTime(still.day))}</p>
        </div>
        <nav className="t-top t-links" aria-label="On this page">
          <a className="t-btn" href="#rec-key">Key</a>
          <a className="t-btn" href="#rec-days">Log</a>
          <a className="t-btn" href="#rec-roots">Sources</a>
          <a className="t-btn" href="#record">Record</a>
        </nav>
      </section>

      <div id="record" className="t-record" tabIndex={-1} data-whole={back ? "" : undefined}>
        <nav className="t-bar" aria-label="Sections of the record">
          <div className="t-wrap">
            <b>The record</b>
            <a href="#rec-key">Key</a>
            <a href="#rec-days">Day by day</a>
            <a href="#rec-years"><Slot as="span" name="years" wait="The years" /></a>
            <a href="#rec-limbs">Limbs</a>
            <a href="#rec-roots">Roots</a>
            <a className="t-up" href="#tree">Back to the tree</a>
          </div>
        </nav>
        <div className="t-wrap">
          <div className="t-rhead">
            <div>
              <p className="t-eyebrow">Beneath the tree</p>
              <h2>The record</h2>
              <p>
                Everything drawn above, as text. Every entry is a link to its source.{" "}
                <span className="on-tree">The arrow beside it takes you to its place on the tree on the day it happened.</span>
              </p>
            </div>
            <Slot as="dl" name="stats" className="t-stats" />
          </div>
          <section id="rec-key">
            <h3>How to read it</h3>
            <ul className="t-key" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: keyRows(standing.merges ?? "Thousands") }} />
            <Slot name="real" className="t-real" />
          </section>
          <section id="rec-days"><Table name="days" /></section>
          <section id="rec-years"><Table name="twelve" /></section>
          <section id="rec-limbs"><Table name="limbs" /></section>
          <section id="rec-roots"><Table name="roots" /></section>
          <Slot as="p" name="foot" className="t-foot" />
        </div>
      </div>
    </PageShell>
  );
}
