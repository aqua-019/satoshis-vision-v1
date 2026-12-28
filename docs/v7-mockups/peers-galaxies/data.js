/* Nine galaxies. The words of a planet are what its page is for; its address was read there on 28 Dec 2026. No number that ages stands here.
   `shape` is said in the panel, and it is what the galaxy looks like. The rest is the drawing:
     arms   [how many, how tightly wound, where the ring lies (0: none), seed]
     light  [arms, ring, cloud, core], how strong each is
     size, ring (0: the inner circle, 1: the outer one), angle on it (degrees), lean [z, x], view [how steeply one looks at it, roll] */
const site = (host) => (path = "/") => `https://${host}${path}`;
const hub = site("xmrhub.io"), rip = site("kyc.rip"), club = site("xmr.club"), rica = site("monerica.com"), gate = site("privacygateway.io"), KAFI = "https://xmrbazaar.com/user/kafi", OURS = "/operate/superstress";

const PEERS = [
  { id: "xmrhub", name: "XMRHUB", kind: "Directory and swap", colour: "#FF9A4A", site: ["xmrhub.io", hub()],
    text: "A directory of wallets, nodes, explorers, merchants and swap rails, with a swap page that works when you are in a hurry.",
    shape: "Two arms: a directory and a swap.",
    planets: [
      ["Directory", "Wallets, nodes, shops and services, by kind.", hub("/directory")], ["Swap", "Crypto to Monero, without an account.", hub("/swap")], ["Market", "Goods for XMR, with escrow or direct.", hub("/shop")],
      ["Jobs", "Find work or hire, paid in XMR.", hub("/jobs")], ["Learn", "Guides, a course and videos.", hub("/learn")], ["Explorer", "Search blocks and transactions.", hub("/explorer")], ["Sticker map", "Monero stickers, spotted around the world.", hub("/sticker-map")]],
    arms: [2, 3.1, 0, 1], light: [1, 0, 0, 1], size: 0.86, ring: 1, angle: -120, lean: [0.3, -0.3], view: [0.5, 0.1] },
  { id: "kycrip", name: "kyc.rip", kind: "No-KYC resources", colour: "#FF7A92", site: ["kyc.rip", rip()],
    text: "The swaps of many services, side by side and without an account, each graded by what it asks of you and what it keeps.",
    shape: "One arm leaves the ring. The bridge leads to xmr.club: one developer runs both.",
    planets: [
      ["Swap", "The rates of many services, side by side.", rip("/swap")], ["Ghost Protocol", "A swap in two legs, with Monero between the two ends.", rip("/ghost")], ["DEX", "Swaps across chains, signed by your own wallet.", rip("/dex")],
      ["Ripley wallet", "A Monero wallet with a swap inside.", rip("/wallet")], ["Mail", "Burner email, encrypted, without a sign-up.", rip("/mail")], ["Radar", "Privacy coins, ranked live.", rip("/radar")], ["Graveyard", "Frozen USDT and USDC, counted live.", rip("/graveyard")]],
    arms: [1, 1.15, 0.42, 2], light: [1, 1.15, 0, 1], size: 0.8, ring: 1, angle: -151, lean: [0.5, 0.25], view: [0.6, -0.08] },
  { id: "xmrclub", name: "xmr.club", kind: "Audited directory", colour: "#C79BFF", site: ["xmr.club", club()],
    text: "No-KYC services, checked by hand and graded by rules that the site publishes. Each entry says when it was last checked.",
    shape: "Wound tight, like its checks. The bridge leads to kyc.rip: one developer runs both.",
    planets: [
      ["Directory", "No-KYC services by category, each with its grade.", club("/directory")], ["Picks", "What the curator actually uses.", club("/picks")], ["Reviews", "What people report, moderated.", club("/reviews")],
      ["Guides", "From buying Monero to picking a wallet.", club("/guides")], ["Methodology", "The rules behind every grade, in public.", club("/methodology")], ["Incidents", "Hacks, exploits and pauses, the day they hit.", club("/incidents")]],
    arms: [2, 7.5, 0, 3], light: [1, 0, 0, 0.9], size: 0.8, ring: 1, angle: 178, lean: [0.25, -0.2], view: [0.42, 0.12] },
  { id: "superbrain", name: "Superbrain", kind: "Self-hosting", colour: "#4FDDF2", site: ["github.com", "https://github.com/brainchainz/Monero-Superbrain"], unit: "One of the five apps in its store.",
    text: "An app store for Umbrel with five Monero apps. Not a site you visit but tools you run on your own hardware.",
    shape: "Five arms, for its five apps.",
    planets: [
      ["Superbrain", "P2Pool mining with a dashboard.", OURS], ["SuperPay", "A till for your shop, on your own hardware.", OURS], ["MoneroSpace", "Your own block explorer and mempool view.", OURS], ["Superstress", "A node for the FCMP++ stressnet, through Tor.", OURS], ["SuperAtomic", "The Monero side of atomic swaps with Bitcoin.", OURS]],
    arms: [5, 1.7, 0, 4], light: [1, 0, 0, 0.8], size: 0.82, ring: 1, angle: 147, lean: [0.55, 0.1], view: [0.7, -0.1] },
  { id: "monerica", name: "Monerica", kind: "Circular economy", colour: "#A3B5FF", site: ["monerica.com", rica()],
    text: "Where Monero is already spent and earned: shops, jobs, freelancers, hosting, non-profits.",
    shape: "A closed ring: what is earned here is spent here.",
    planets: [
      ["Businesses", "The shops, by category.", rica("/businesses")], ["Jobs", "Jobs and freelancers.", rica("/jobs")], ["Web hosting", "Hosts that take Monero.", rica("/web-hosting")], ["VPNs", "VPNs and proxies that take Monero.", rica("/vpns")],
      ["Exchanges", "Where to swap into Monero.", rica("/exchanges")], ["Non-profits", "Causes that take Monero.", rica("/non-profits")], ["Wallets", "Wallets for Monero.", rica("/wallets")]],
    arms: [2, 2, 0.68, 5], light: [0.12, 1.5, 0, 0.8], size: 0.8, ring: 1, angle: 116, lean: [0.45, -0.25], view: [0.46, -0.12] },
  { id: "privacygateway", name: "Privacy Gateway", kind: "Swap, pool and cards", colour: "#B7EE5A", site: ["privacygateway.io", gate()],
    text: "One operator with several rails: a swap desk, a mining pool, prepaid cards and a public node.",
    shape: "Three arms: swap, mine, spend.",
    planets: [
      ["Swap", "Bitcoin and Monero, without a sign-up.", gate()], ["Mining pool", "Its own pool for Monero.", gate("/mining-pool")], ["Cards", "A prepaid Visa. It asks for a name and an email address.", gate("/prepaid-cards")], ["RPC node", "A public node for your wallet.", gate("/rpc-node")]],
    arms: [3, 2.5, 0, 6], light: [1, 0, 0, 1], size: 0.8, ring: 0, angle: 74, lean: [0.3, 0.3], view: [0.6, 0.1] },
  { id: "kathie", name: "Kathie", kind: "Artist", colour: "#7DEBDA", site: ["xmrbazaar.com", KAFI], unit: "Her shop is on a break, her tip jar is not.",
    text: "She makes stickers, and sells them as kafi. The shop is on a break right now.",
    shape: "Small, and full of colour.",
    planets: [["Lucky Cats", "Stickers of lucky cats.", KAFI], ["XMR Bear", "A bear on a sticker.", KAFI], ["Piggy bank", "A pink piggy bank on a sticker.", KAFI], ["Monerochan", "Stickers of Monerochan.", KAFI], ["Tips", "Send her a tip, on XMRChat.", "https://xmrchat.com/kath"]],
    arms: [2, 1.2, 0, 7], light: [0.6, 0, 0.4, 0.5], size: 0.58, ring: 1, angle: 29.5, lean: [0.45, -0.1], view: [0.55, -0.1] },
  { id: "cakewallet", name: "Cake Wallet", kind: "Wallet", colour: "#5CC3F7", site: ["cakewallet.com", "https://cakewallet.com/"], unit: "One of its apps and pages.",
    text: "An open-source wallet that leaves the keys with you. A second app turns another phone into the one that holds them.",
    shape: "Two on one thread, like its two phones.",
    planets: [["Cupcake", "Turns an old phone into an offline signer.", "https://cupcakewallet.com/"], ["Monero.com", "The build for Monero alone.", "https://monero.com/"], ["Cake Pay", "Gift cards, paid with crypto.", "https://cakepay.com/"], ["Swap", "Swaps inside the wallet.", "https://docs.cakewallet.com/features/basic/swap"], ["Docs", "Guides and answers.", "https://docs.cakewallet.com/"]],
    arms: [2, 2.6, 0, 8], light: [1, 0, 0, 1], size: 0.68, ring: 1, angle: -28, lean: [0.3, 0.2], view: [0.52, 0.08] },
  { id: "mac", name: "Monero Arts Culture", kind: "Our own, an art collective", colour: "#DCE4EE", site: null,
    text: "A collective for fine art, both things and files.",
    shape: "Still a cloud, without a planet. It is named here before it exists.",
    planets: [],
    arms: [2, 1, 0, 9], light: [0, 0, 1, 0.35], size: 0.86, ring: 0, angle: -74, lean: [0.3, -0.2], view: [0.55, -0.1] },
];
/** For the scene, which reads places in a list. */
const G = PEERS.map((p) => [p.name, p.kind, p.colour, p.text, p.shape, "", p.planets, p.arms, p.light, p.size, p.ring, p.angle, ...p.lean, p.view]);
