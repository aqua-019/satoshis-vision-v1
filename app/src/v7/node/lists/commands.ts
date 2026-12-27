/**
 * Every command of the Node page, once. What stands in `run` is what the page shows and what it
 * copies, byte for byte, and verify-p-node keeps a list of its own beside this one.
 *
 * They hold to three rules: none opens a port to the world, none runs as root without need, and what
 * one of them fetches is checked by another before it runs.
 */
export interface Command {
  run: string;
  /** Where it was read. */
  from: string;
  /** The word in it that the reader replaces, or that a live figure does. */
  own?: "VERSION" | "/YOUR_DRIVE" | "YOUR_ADDRESS" | "YOUR_WALLET_ADDRESS" | "192.168.1.10";
  /** A line of a file, and not of a terminal. */
  file?: true;
  /** Why it runs as root. */
  root?: string;
  /** It fetches something that runs later: this one checks it. */
  check?: string;
}

const IMAGE = "ghcr.io/sethforprivacy/simple-monerod:latest";
const IMAGE_NOTES = "https://github.com/sethforprivacy/simple-monerod-docker";
const GUIDE = "https://www.getmonero.org/resources/user-guides/verification-allos-advanced.html";
const BUILD = "https://github.com/monero-project/monero#compiling-monero-from-source";
const NETWORKS = "https://github.com/monero-project/monero/blob/master/docs/ANONYMITY_NETWORKS.md";
const DOCKER = "Docker takes orders from root only";
const TOR = "the file belongs to Tor";
/** A pruned node that keeps to itself: no port at the router, and answers for this machine only. */
const PRUNED = "--prune-blockchain --no-igd --rpc-restricted-bind-ip=127.0.0.1 --rpc-restricted-bind-port=18089 --detach";

export const COMMANDS = {
  // Docker. The image has a signature: the name in it is the workflow that builds it.
  imageCheck: {
    run: `cosign verify ${IMAGE} --certificate-oidc-issuer https://token.actions.githubusercontent.com --certificate-identity https://github.com/sethforprivacy/simple-monerod-docker/.github/workflows/update-image-on-push.yml@refs/heads/main`,
    from: `${IMAGE_NOTES}/blob/main/.github/workflows/update-image-on-push.yml`,
  },
  imageRun: {
    run: `sudo docker run -d --restart unless-stopped --name="monerod" -p 127.0.0.1:18089:18089 -v bitmonero:/home/monero/.bitmonero ${IMAGE} --rpc-restricted-bind-ip=0.0.0.0 --rpc-restricted-bind-port=18089 --no-igd --no-zmq --enable-dns-blocklist --prune-blockchain`,
    from: IMAGE_NOTES, root: DOCKER, check: "imageCheck",
  },
  imageLog: { run: "sudo docker logs -f monerod", from: IMAGE_NOTES, root: DOCKER },

  // Raspberry Pi. Whoever fetches a second time gets the new files in the place of the old ones: -O sees to that, and the
  // folder has a name without a version. The hash is looked for in the signed part of the list, and nowhere else in the file.
  piGet: { run: "wget -O linuxarm8 https://downloads.getmonero.org/cli/linuxarm8", from: "https://www.getmonero.org/downloads/", check: "piCheck" },
  piList: { run: "wget -O hashes.txt https://www.getmonero.org/downloads/hashes.txt && wget -O binaryfate.asc https://raw.githubusercontent.com/monero-project/monero/master/utils/gpg_keys/binaryfate.asc", from: GUIDE },
  piCheck: { run: `gpg --import binaryfate.asc && gpg --decrypt hashes.txt | grep "$(sha256sum linuxarm8 | cut -d ' ' -f 1)"`, from: GUIDE },
  piOpen: { run: "tar xf linuxarm8 --one-top-level=monero-cli --strip-components=1 && cd monero-cli", from: "https://www.getmonero.org/downloads/" },
  piRun: { run: `./monerod --data-dir=/YOUR_DRIVE/monero ${PRUNED}`, from: "https://github.com/monero-project/monero#on-the-raspberry-pi", own: "/YOUR_DRIVE" },

  // From source. The keys come in before the checkout: a released version lacks those of some who sign.
  sourceGet: { run: "git clone --recursive https://github.com/monero-project/monero", from: BUILD, check: "sourceCheck" },
  sourceCheck: { run: "cd monero && gpg --import utils/gpg_keys/*.asc && git verify-tag vVERSION", from: "https://github.com/monero-project/monero/tree/master/utils/gpg_keys", own: "VERSION" },
  sourceTag: { run: "git checkout vVERSION && git submodule update --init --force", from: BUILD, own: "VERSION" },
  sourceMake: { run: "make -j$(nproc)", from: BUILD },
  sourceRun: { run: `cd build/*/*vVERSION*/release/bin && ./monerod ${PRUNED}`, from: "https://github.com/monero-project/monero/blob/master/Makefile", own: "VERSION" },

  // Behind Tor and I2P
  onionDir: { run: "HiddenServiceDir /var/lib/tor/monero", from: NETWORKS, file: true },
  onionPort: { run: "HiddenServicePort 18084 127.0.0.1:18084", from: NETWORKS, file: true },
  onionStart: { run: "sudo systemctl restart tor", from: NETWORKS, root: "Tor belongs to the system" },
  onionName: { run: "sudo cat /var/lib/tor/monero/hostname", from: NETWORKS, root: TOR },
  stop: { run: "./monerod exit", from: "https://github.com/monero-project/monero/blob/master/src/daemon/command_server.cpp" },
  outTor: { run: "tx-proxy=tor,127.0.0.1:9050,16", from: NETWORKS, file: true },
  outI2p: { run: "tx-proxy=i2p,127.0.0.1:4447,16", from: NETWORKS, file: true },
  inTor: { run: "anonymous-inbound=YOUR_ADDRESS.onion:18084,127.0.0.1:18084,16", from: NETWORKS, own: "YOUR_ADDRESS", file: true },
  onionAsk: { run: "curl --socks5-hostname 127.0.0.1:9050 http://YOUR_ADDRESS.onion:18084", from: NETWORKS, own: "YOUR_ADDRESS" },

  // Is it in step?
  ask: { run: "curl -s http://localhost:18089/get_info | jq '.height, .target, .nettype'", from: "https://docs.getmonero.org/rpc-library/monerod-rpc/#get_info" },
} satisfies Record<string, Command>;
