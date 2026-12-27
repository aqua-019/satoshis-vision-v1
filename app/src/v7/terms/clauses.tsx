/**
 * The fourteen clauses, each behind a plain sentence. They are the old page's, word for word, and
 * verify-terms holds every one of them to its wording. The plain sentences are there to help, and the
 * page says above them that the clause is the one that counts.
 */
import * as React from "react";

const CONTACT = "aqua@xmr.irish";

interface Said {
  n: number;
  /** Its anchor: /about/terms#identity. */
  id: string;
  title: string;
  /** What the mockup calls it, and the sentence before it. */
  head: string;
  plain: React.ReactNode;
  children?: React.ReactNode;
}

function Clause({ n, id, title, head, plain, children }: Said) {
  // The one that never changes stands open, because a reader of the page may read just what can be seen.
  const fixed = id === "identity";
  return (
    <li id={id} data-terms-section={id} className={fixed ? "fix" : undefined}>
      <span className="no">{n}</span>
      <div>
        <h3>{head}</h3>
        <p className="pl">{plain}</p>
        {children
          ? <details open={fixed}><summary>The full clause: {title}</summary><div className="full">{children}</div></details>
          : <p className="whole">That is the full clause: {title}</p>}
      </div>
    </li>
  );
}

const CLAUSES = [
  <Clause key="what" n={1} id="what" title="What this service is" head="What this is" plain="A place to learn, and a window on the chain. It is not a bank and not a shop.">
    <p>
      xmr.irish is an educational hub and a live mempool and network explorer for the Monero
      mainnet. It reads public data from Monero nodes and public APIs and presents it
      alongside written explanations.
    </p>
    <p>
      <strong>It is not a financial service.</strong> xmr.irish:
    </p>
    <ul>
      <li>does not exchange, swap, buy, sell, or trade any asset;</li>
      <li>does not take custody of funds, and holds no balance for anyone;</li>
      <li>
        does not operate a wallet, and never asks for, generates, stores, or transmits a
        private key, seed phrase, view key, or wallet file;
      </li>
      <li>does not process payments;</li>
      <li>has no user accounts.</li>
    </ul>
    <p>
      The site holds no funds and is technically incapable of moving money. Nothing on it is
      an offer, a solicitation, or a brokered service of any kind. It embeds no third-party
      service: there is no exchange widget, no swap interface, and no embedded frame of any
      kind anywhere on this site.
    </p>
  </Clause>,
  <Clause key="identity" n={2} id="identity" title="Identity: no KYC, ever" head="Who you are" plain="We never ask. Not today and not later. This clause can’t be changed.">
    <div data-terms-nokyc>
      <p>
        <strong>
          xmr.irish will never request, collect, or verify your identity. There is no Know
          Your Customer procedure on this site, there never has been one, and one will never
          be introduced.
        </strong>
      </p>
      <p>
        This is not a current policy that may change with circumstances. It is a permanent
        term of this service. Specifically, and without exception:
      </p>
      <ul>
        <li>We will never ask for your name, address, date of birth, or nationality.</li>
        <li>
          We will never ask for a government-issued identity document, a photograph, a selfie,
          a proof of address, or a biometric sample.
        </li>
        <li>We will never ask for a phone number, and no part of this site sends SMS or places calls.</li>
        <li>We will never ask for an email address, and there is no mailing list.</li>
        <li>We will never ask for Source of Funds or Source of Wealth information.</li>
        <li>
          We will never run an AML screen, a transaction-risk score, or a blockchain-analytics
          check against anything you look at.
        </li>
        <li>
          We will never require an account, a login, a session, a token, or a registration of
          any kind in order to use any part of this site.
        </li>
      </ul>
      <p>
        <strong>No personal information is verified, because none is collected.</strong> There is no
        field anywhere on xmr.irish into which personal information can be entered.
      </p>
      <p>
        This term cannot be satisfied by a future change of business model, because there is
        no business model: see section 8.
      </p>
    </div>
  </Clause>,
  <Clause key="custody" n={3} id="custody" title="Custody and funds" head="Your money" plain="We never hold it, so we can’t freeze it, lose it or send it back.">
    <p>
      xmr.irish is <strong>entirely non-custodial</strong>. It never holds, controls, freezes, seizes,
      delays, or returns funds, because it never receives them.
    </p>
    <p>
      It follows that certain risks common to crypto services do not exist here, and cannot be
      introduced:
    </p>
    <ul>
      <li>Your funds cannot be frozen by this site, because this site never holds them.</li>
      <li>
        No deposit can be flagged, blocked, or held pending verification, because there are no
        deposits.
      </li>
      <li>
        There is no refund policy, because there is nothing to refund. Nothing on xmr.irish
        costs anything.
      </li>
      <li>
        There are no transaction limits, no liquidity partners, and no upstream provider that
        could impose conditions of its own.
      </li>
    </ul>
    <p>
      <strong>Donations.</strong> The site accepts voluntary donations in Monero through a third-party
      fundraising page (Kuno). That link is an ordinary hyperlink: your browser makes no
      request to it until you click it, and the site displays no total, no widget, and no
      badge from it. Donations are gifts, are not payment for any service, confer no rights or
      entitlements, and are not refundable. Once you leave for that page, that platform&rsquo;s
      own terms apply, and we have no visibility into and no control over it.
    </p>
  </Clause>,
  <Clause key="data" n={4} id="data" title="Data: what is collected, and what is honestly still true" head="Your data" plain="We keep no log and set no cookie. If you look up a payment, its ID goes through our server to a node, and we don’t store it.">
    <p>
      <strong>We operate a strict no-log policy.</strong> xmr.irish keeps no logs of its own: no access
      log, no analytics store, no user database, no search history, no record of which
      transactions or blocks anyone looked up. There is nothing to keep, because there is no
      identifier for a reader to key a record against.
    </p>
    <p>There is no tracking of any kind:</p>
    <ul>
      <li>
        <strong>No analytics, beacons, tracking pixels, cookies, fingerprinting, or advertising.</strong>{" "}
        None of it is present in the source, and the site is served under a
        Content-Security-Policy of <code>connect-src &apos;self&apos;</code>, which forbids your
        browser from opening a connection to any other origin. A build gate
        (<code>verify-origins.mjs</code>) sweeps the source tree for off-origin fetches and
        separately drives the site in a real browser counting the requests that actually
        leave.
      </li>
      <li>
        <strong>No consent banner</strong>, because there is nothing to consent to.
      </li>
      <li>
        <strong>No CAPTCHAs, bot challenges, or interstitials.</strong> Absent by decision, permanently.
        The machinery that makes much of the web hostile to Tor is not in this repository and
        is not coming.
      </li>
      <li>
        <strong>The fonts are local.</strong> Fourteen font files are served from this origin. No font
        network is told which page you opened.
      </li>
      <li>
        <strong>Third parties never see you.</strong> The site does read outside sources &mdash; market
        data, repository activity, a public census of Monero nodes. Every one of those is
        fetched by the server on the site&rsquo;s behalf, so your address reaches them exactly
        never. Outbound links are served with <code>Referrer-Policy: no-referrer</code>, so a site
        you open from here is not told where you came from.
      </li>
    </ul>
    <p>
      <strong>What we will not overclaim.</strong> A term that overstates its own guarantees is worse
      than none, so:
    </p>
    <ul>
      <li>
        The site is served by a hosting provider that meters requests the way any internet
        origin does. We do not receive, request, or retain reader-identifying data from it,
        and caching collapses simultaneous readers into a single upstream fetch &mdash; so
        even the operator&rsquo;s view is that a page was read, never who read it. We cannot
        make promises on a host&rsquo;s behalf, and we do not.
      </li>
      <li>
        <strong>Your browser stores a small amount of data locally</strong>, on your own machine, under
        an <code>xmri.</code> prefix: the last good market data, a short-lived feed cache, and your
        own display preferences. None of it identifies you, none of it is transmitted
        anywhere, and no transaction-identifiable data is written to it. Clearing your
        browser&rsquo;s site data removes all of it.
      </li>
      <li>
        <strong>If you use the transaction tracker, that transaction id reaches this site&rsquo;s
        server</strong>, because looking it up requires asking a node. It is not stored, not logged
        against you, and not associated with anything &mdash; but it is transmitted, and we
        say so rather than pretending otherwise.
      </li>
    </ul>
    <p>
      <strong>Links you share.</strong> A link copied from this site may carry a query parameter naming
      what you were looking at: a block, a peer brief, a chart range, or a timeline event. None
      of these names you &mdash; there is no name, account, session id, or reader identifier to
      put there, because none exists.
    </p>
    <p>
      <strong>A transaction is different.</strong> When you open one on the Mempool page, the address bar
      does not name it. The link that the page&rsquo;s <code>copy link</code> button makes does
      (<code>/live/mempool/tx/&hellip;</code>), and so does the address of a page opened with such a
      link: if you share it, whoever opens it learns which transaction you were looking at.
      Treat it accordingly.
    </p>
  </Clause>,
  <Clause key="access" n={5} id="access" title="Access, availability, and the absence of gatekeeping" head="Who may come in" plain="Anyone, from anywhere, also through Tor and without JavaScript.">
    <p>
      <strong>Anyone may use xmr.irish, from anywhere, without asking.</strong> There is no registration,
      no account, no approval, no waitlist, and no geographic restriction. We do not block
      countries, IP ranges, VPNs, Tor exit nodes, or I2P.
    </p>
    <p>
      <strong>We cannot suspend, ban, or terminate you</strong>, because there is no account to suspend
      and no relationship to terminate. There is no user record, so there is nothing that
      could be revoked at anyone&rsquo;s discretion.
    </p>
    <p>
      <strong>Every page works with JavaScript disabled.</strong> This site does not require JavaScript
      in order to be read. All routes are real HTML generated at build time. Tor Browser at
      its Safest setting reads this site whole. Live data enriches a page; it is never the
      price of admission.
    </p>
    <p>
      <strong>Availability is best-effort.</strong> The site is provided free of charge with no uptime
      guarantee, no service level, and no support obligation. It may be slow, degraded, or
      offline. Where a live data feed fails, the site shows the last known value marked{" "}
      <code>STALE &middot; reconnecting</code>, or an em-dash &mdash; it never invents a substitute
      figure.
    </p>
  </Clause>,
  <Clause key="accuracy" n={6} id="accuracy" title="Accuracy, and what nothing here is" head="Is it right?" plain="A live figure is one that we received, or it is a dash. Check what matters with your own node. Nothing here is advice.">
    <p>
      <strong>Every figure on a live surface is one the site actually received, or it is an
      em-dash.</strong>{" "}
      It is never a plausible guess wearing the clothes of a measurement. Where educational
      simulators display invented values, they are labelled as simulations, in the one part of
      the site where invented values are permitted.
    </p>
    <p>
      Nevertheless, blockchain data is read from public sources that can be delayed,
      incomplete, or wrong, and written explanations can go out of date. Verify anything that
      matters against a node you run yourself. The site tells you where every number comes
      from on its Sources &amp; provenance page, so that you can.
    </p>
    <p>
      <strong>Nothing on xmr.irish is financial, investment, legal, or tax advice.</strong> It is
      educational material about a cryptocurrency and its protocol. No content here is a
      recommendation to buy, sell, hold, or transact in anything. The operator is not a
      financial advisor, a broker, or a lawyer.
    </p>
    <p>
      <strong>You are responsible for your own compliance.</strong> Laws concerning cryptocurrency
      ownership, transfer, privacy tooling, and taxation differ by jurisdiction and change.
      Determining what applies to you is your responsibility, not this site&rsquo;s. The site
      describes what the law is in various places as an educational matter; it does not tell
      you what to do about it.
    </p>
    <p>
      <strong>Mention is not endorsement.</strong> The site links to and describes third-party projects,
      wallets, pools, exchanges and services, including a page of peer projects and a
      directory of trading venues. These are editorial descriptions, not recommendations or
      guarantees, and no third-party service is embedded or operated here. Each third party
      has its own terms and its own risks; review them yourself. We receive no payment,
      commission, referral fee, or consideration of any kind for any mention or link on this
      site &mdash; see section 8.
    </p>
  </Clause>,
  <Clause key="content" n={7} id="content" title="Content and reuse" head="Taking it with you" plain="Quote it, translate it, teach from it. If you take a large part, say where it is from.">
    <p>The source code of this site is public and MIT-licensed; see section 11.</p>
    <p>
      Written explanations, editorial content and design are the work of the operator. You are
      welcome to quote, teach from, translate and link to this material. If you republish a
      substantial part of it, attribute it and link back &mdash; not as a licence condition,
      but because a site whose whole argument is that claims should be checkable would rather
      readers could find the original.
    </p>
  </Clause>,
  <Clause key="funding" n={8} id="funding" title="How it is funded, and why these terms can be absolute" head="Who pays" plain="Gifts, and the operator. So there is nobody who could ask for an exception.">
    <p>
      xmr.irish is non-profit and independent. It has no company behind it, no sponsor, no
      advertising, no affiliate arrangements, no referral revenue, no paid placements, and no
      data to sell. It is funded by voluntary donations and by the operator.
    </p>
    <p>
      This is stated in the terms rather than in marketing copy because it is the reason the
      sections above can be unconditional: <strong>there is nobody to sell an exception to.</strong> A
      site that monetised its readers would eventually need to know something about them. This
      one has no such pressure, and so it has built itself to be incapable.
    </p>
  </Clause>,
  <Clause key="legal" n={9} id="legal" title="Legal process, takedown requests, and abuse complaints" head="Demands from others" plain="We weigh each one on its merits. What we don’t have, we can’t hand over.">
    <p>
      We evaluate any takedown request, abuse complaint, or third-party demand on its merits,
      in writing, rather than acting on it automatically.
    </p>
    <p>
      Because the site keeps no user records, <strong>a request for user data cannot be complied
      with</strong>: there is no log, no account, no identifier, and no stored record of who read
      what. This is not a policy of refusal &mdash; it is a property of how the site is built.
      We do not undertake to break the law, and we do not undertake to voluntarily assist
      requests that seek data we have deliberately arranged not to hold.
    </p>
    <p>
      Where a request concerns published content rather than user data, we will read it,
      respond, and correct genuine errors &mdash; the site&rsquo;s own standard is that a
      claim which cannot be verified does not ship. We do not remove accurate, lawfully
      published educational material on request alone.
    </p>
    <p>
      Requests, corrections and reports may be sent to{" "}
      <a
        href={`mailto:${CONTACT}`}
       
      >
        <strong>{CONTACT}</strong>
      </a>
      .
    </p>
  </Clause>,
  <Clause key="use" n={10} id="use" title="Acceptable use" head="Please don’t" plain="Break it, break in, or hammer it. That is all.">
    <p>
      Use of this site is subject to almost nothing, but not quite nothing. Do not:
    </p>
    <ul>
      <li>
        attempt to disrupt, overload, or damage the site or the infrastructure it depends on;
      </li>
      <li>attempt to gain unauthorised access to any system;</li>
      <li>
        scrape the site at a volume that degrades it for others &mdash; the source and the
        underlying data are public, so if you want the data in bulk, run a node or use the
        repository rather than hammering this origin.
      </li>
    </ul>
    <p>
      There is no penalty mechanism attached to this section, because there are no accounts to
      penalise. It is a request, made in the only terms available.
    </p>
  </Clause>,
  <Clause key="source" n={11} id="source" title="Source code" head="The code" plain="It is public, under the MIT licence.">
    <p>
      The source code of this site is publicly available and released under the MIT Licence.
      You may read it, audit it, run it, fork it, and verify every claim in these terms
      against it. The verification gates named throughout this document are in that repository
      and run on every build &mdash; including one whose only job is to prove that the
      guarantee in section 2 has not been quietly weakened.
    </p>
  </Clause>,
  <Clause key="warranty" n={12} id="warranty" title="Warranty and liability" head="No guarantee" plain="You use the site as it is, and at your own risk.">
    <p>
      The site is provided <strong>&ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without
      warranty of any kind</strong>, express or implied, including any warranty of merchantability,
      fitness for a particular purpose, accuracy, or non-infringement.
    </p>
    <p>
      To the maximum extent permitted by applicable law, the operator is not liable for any
      loss or damage arising from use of, or inability to use, this site &mdash; including
      financial loss, loss of data, or loss arising from reliance on information published
      here. You use it at your own risk, and you verify what matters.
    </p>
    <p>Nothing in these terms limits liability that cannot lawfully be limited.</p>
  </Clause>,
  <Clause key="changes" n={13} id="changes" title="Changes to these terms" head="If this changes" plain="The date at the top changes too. Clause 2 stays as it is.">
    <p>
      These terms may be updated as the site changes. The effective date at the top will
      change with them, and material changes will be noted in the site&rsquo;s release notes.
    </p>
    <p>
      <strong>One part of these terms is not subject to change.</strong> The commitment in section 2
      &mdash; that xmr.irish will never request, collect, or verify identity, and will never
      introduce a KYC procedure &mdash; <strong>is permanent</strong>. It is not a policy under review.
      Were the site ever to be transferred, sold, or discontinued, the honest outcome is that
      it goes offline, not that it acquires identity checks. If you ever encounter a page on
      this domain asking you for identity documents, it is not this site.
    </p>
  </Clause>,
  <Clause key="contact" n={14} id="contact" title="Contact" head="Write to us" plain={<a href={`mailto:${CONTACT}`}>{CONTACT}</a>} />,
];

export default function Clauses() {
  // On a page that is loaded the browser goes to the anchor by itself. For one that is opened from
  // another page the router leaves an address with an anchor to the page.
  React.useEffect(() => { document.getElementById(window.location.hash.slice(1))?.scrollIntoView(); }, []);
  return <ol id="clauses" className="cls">{CLAUSES}</ol>;
}
