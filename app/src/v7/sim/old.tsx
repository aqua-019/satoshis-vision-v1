/** A simulator that has no folder yet: its name, its chip, and then itself as it was, with its own controls and words. */
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { PROTOCOL_VIEWS } from "@/views/protocols";
import { SIMS } from "./list";
import { Model, More, hueOf } from "./more";
import type { Opened } from "./open";
import "./old.css";

export default function Old({ id }: Opened) {
  const data = useMoneroLive(), { name, what } = SIMS.find((s) => s.id === id)!, View = PROTOCOL_VIEWS.find((v) => v.id === id)!.Component;
  return (
    <div className="old" style={hueOf(id)}>
      <div className="wrap">
        <div className="crumb" />
        <h1 id="page-title" className="t">{name} <em>{what}</em></h1>
        <div className="chips"><Model /></div>
      </div>
      <div className="sim-frame"><React.Suspense fallback={<div className="mono dim route-loading">loading simulator…</div>}><View data={data} /></React.Suspense></div>
      <div className="wrap"><More at={id} /></div>
    </div>
  );
}
