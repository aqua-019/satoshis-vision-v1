/**
 * Every command of the Mine page, once. What stands in `run` is what the page shows and what it copies,
 * byte for byte, and verify-mine keeps a list of its own beside this one. The rules are those of
 * ../node/commands.ts: none opens a port to the world, none runs as root without need, and what one of
 * them fetches is checked before it runs.
 *
 * The lines for the node and for P2Pool are P2Pool's own, with --no-igd and --no-upnp added to them. Without
 * these two both ask the router to open a port, and that is something to do on purpose.
 */
import type { Command } from "../node/commands.ts";

const P2POOL = "https://github.com/SChernykh/p2pool", XMRIG = "https://github.com/xmrig/xmrig";
const WINDOWS = `${P2POOL}#mining-on-windows`, LINUX = `${P2POOL}#mining-on-gnulinux`, MACOS = `${P2POOL}#macos`;
const NODE = "--zmq-pub tcp://127.0.0.1:18083 --out-peers 32 --in-peers 64 --add-priority-node=p2pmd.xmrvsbeast.com:18080 --add-priority-node=nodes.hashvault.pro:18080 --enforce-dns-checkpointing --enable-dns-blocklist --no-igd";
const POOL = "--host 127.0.0.1 --wallet YOUR_WALLET_ADDRESS --mini --no-upnp";
/** Homebrew and Termux check for themselves what they fetch. */
const ITSELF = "itself";

export const COMMANDS = {
  // Windows
  winNode: { run: `.\\Monero\\monerod.exe ${NODE}`, from: WINDOWS },
  winPool: { run: `.\\p2pool.exe ${POOL}`, from: WINDOWS, own: "YOUR_WALLET_ADDRESS" },
  winMiner: { run: ".\\xmrig.exe -o 127.0.0.1:3333", from: WINDOWS },

  // Linux, and three of them on macOS too
  pages: { run: "sudo sysctl vm.nr_hugepages=3072", from: LINUX, root: "it sets memory aside for the whole system" },
  node: { run: `./monerod ${NODE}`, from: LINUX },
  pool: { run: `./p2pool ${POOL}`, from: LINUX, own: "YOUR_WALLET_ADDRESS" },
  miner: { run: "./xmrig -o 127.0.0.1:3333", from: LINUX },
  log: { run: "grep -E 'WARNING|ERROR' p2pool.log", from: LINUX },

  // macOS. P2Pool signs none of its source, so what there is to compare is the commit.
  macNeeds: { run: "brew update && brew install git cmake libuv zmq libpgm curl", from: MACOS, check: ITSELF },
  macGet: { run: "git clone --recursive https://github.com/SChernykh/p2pool", from: MACOS, check: "macCheck" },
  macCheck: { run: "git -C p2pool log -1 --format=%H", from: `${P2POOL}/commits/master` },
  macBuild: { run: "cd p2pool && mkdir build && cd build && cmake .. && make -j$(sysctl -n hw.logicalcpu)", from: MACOS },

  // Android. XMRig signs each commit of a release, and its key lies beside the source.
  phoneNeeds: { run: "pkg install git build-essential cmake libuv libzmq libcurl openssl", from: `${P2POOL}#android-termux`, check: ITSELF },
  phoneGet: { run: "git clone https://github.com/xmrig/xmrig && mkdir xmrig/build && cd xmrig/build", from: XMRIG, check: "phoneCheck" },
  phoneCheck: { run: "pkg install gnupg && gpg --import ../doc/gpg_keys/xmrig.asc && git verify-commit HEAD", from: `${XMRIG}/tree/master/doc/gpg_keys` },
  phoneBuild: { run: "cmake .. -DWITH_HWLOC=OFF && make -j$(nproc)", from: `${XMRIG}/blob/master/doc/build/CMAKE_OPTIONS.md` },
  phoneMiner: { run: "./xmrig -o 192.168.1.10:3333", from: `${P2POOL}#general-considerations`, own: "192.168.1.10" },
} satisfies Record<string, Command>;
