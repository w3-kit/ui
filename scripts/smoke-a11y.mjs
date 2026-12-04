// Smoke test: render every accessible state of TokenCreate + ChainSelector
// and run axe-core on each one.
//
// Run with: `npx tsx scripts/smoke-a11y.mjs`
//
// Limitation: only static HTML is examined (no event simulation). It catches
// ARIA wiring mistakes (missing labels, wrong roles, missing button text)
// which is most of what you'd fail axe on by default.

import { JSDOM } from "jsdom";

// Wire up JSDOM BEFORE loading React. The wrapped HTML is representative of
// a real consumer's <html>: lang set, title set, body present. axe checks
// those out-of-the-box.
const dom = new JSDOM(
  '<!doctype html><html lang="en"><head><title>Token create</title></head><body></body></html>',
  { url: "http://localhost/", pretendToBeVisual: true },
);

const w = dom.window;
for (const k of [
  "window",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLAnchorElement",
  "Element",
  "Node",
  "getComputedStyle",
  "CSS",
  "DOMParser",
  "NodeFilter",
]) {
  Object.defineProperty(globalThis, k, {
    configurable: true,
    writable: true,
    value: w[k],
  });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  writable: true,
  value: w.navigator,
});

// JSDOM doesn't ship canvas; axe probes it for color-contrast checks.
// Stubs that return undefined so axe skips the rule gracefully.
Object.defineProperty(w.HTMLCanvasElement.prototype, "getContext", {
  configurable: true,
  writable: true,
  value: () => null,
});

const axe = await import("axe-core");

const React = (await import("react")).default ?? (await import("react"));
const ReactDOMServer = (await import("react-dom/server")).default;

const { ChainSelector } = await import("../registry/w3-kit/chain-selector/chain-selector.tsx");
const { TokenCreate } = await import("../registry/w3-kit/token-create/token-create.tsx");
const { CrossChainBridge } =
  await import("../registry/w3-kit/cross-chain-bridge/cross-chain-bridge.tsx");
const { bridgeDraftError, parseBridgeAmount } =
  await import("../registry/w3-kit/cross-chain-bridge/utils.ts");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

assert(parseBridgeAmount("1.5") === 1.5, "parseBridgeAmount accepts 1.5");
assert(parseBridgeAmount(".5") === 0.5, "parseBridgeAmount accepts .5");
assert(parseBridgeAmount("0") === null, "parseBridgeAmount rejects 0");
assert(parseBridgeAmount("1.2.3") === null, "parseBridgeAmount rejects extra dots");
assert(
  bridgeDraftError({
    sourceChainId: 1,
    destinationChainId: 137,
    tokenId: "usdc",
    amount: "1",
  }) === null,
  "a complete draft is submittable",
);
assert(
  bridgeDraftError({
    sourceChainId: 1,
    destinationChainId: 1,
    tokenId: "usdc",
    amount: "1",
  }) === "Source and destination must differ.",
  "source and destination must differ",
);
assert(
  bridgeDraftError({
    sourceChainId: 1,
    destinationChainId: 137,
    tokenId: "usdc",
    amount: "",
  }) === "Enter an amount greater than zero.",
  "empty amount is blocked",
);
console.log("[ OK ] bridgeDraftError / parseBridgeAmount");

async function runAxe(label) {
  const results = await axe.default.run(globalThis.document, {
    resultTypes: ["violations"],
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
  });
  const critical = results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  if (critical.length > 0) {
    console.error(`\n[FAIL] ${label}:`);
    for (const v of critical) {
      console.error(`  - ${v.id} (${v.impact}): ${v.help}`);
      console.error(
        `    nodes: ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
      );
    }
    return false;
  }
  console.log(`[ OK ] ${label}`);
  return true;
}

function renderToBody(element) {
  globalThis.document.body.innerHTML = "";
  const html = ReactDOMServer.renderToStaticMarkup(element);
  globalThis.document.body.innerHTML = html;
}

const chains = [
  {
    chainId: 1,
    name: "Ethereum",
    symbol: "ETH",
    color: "#627eea",
    ecosystem: "evm",
    currency: "ETH",
    explorerHost: "etherscan.io",
  },
  {
    chainId: 137,
    name: "Polygon",
    symbol: "MATIC",
    color: "#8247e5",
    ecosystem: "evm",
    currency: "MATIC",
    explorerHost: "polygonscan.com",
  },
  {
    chainId: "mainnet-beta",
    name: "Solana",
    symbol: "SOL",
    color: "#9945ff",
    ecosystem: "solana",
    currency: "SOL",
    explorerHost: "solscan.io",
  },
];

const cases = [
  [
    "ChainSelector (basic)",
    React.createElement(ChainSelector, {
      chains,
      onSelect: () => {},
    }),
  ],
  [
    "ChainSelector (searchable + selected)",
    React.createElement(ChainSelector, {
      chains,
      selectedChainId: 1,
      searchable: true,
      showTestnetToggle: true,
      onSelect: () => {},
    }),
  ],
  [
    "TokenCreate (idle, chain step)",
    React.createElement(TokenCreate, {
      chains,
      onDeploy: async () => ({
        address: "0xAbcdef0000000000000000000000000000000001",
        txHash: "0xfeed00000000000000000000000000000000000000000000000000000000",
      }),
    }),
  ],
];

let allOk = true;
for (const [label, el] of cases) {
  try {
    renderToBody(el);
    allOk = (await runAxe(label)) && allOk;
  } catch (err) {
    console.error(`[ERR ] ${label}: ${err.stack || err.message}`);
    allOk = false;
  }
}

const bridgeTokens = [
  { id: "usdc", symbol: "USDC", name: "USD Coin", decimals: 6 },
  { id: "eth", symbol: "ETH", name: "Ether", decimals: 18 },
];

const bridgeCases = [
  [
    "CrossChainBridge (quoted)",
    React.createElement(CrossChainBridge, {
      chains,
      tokens: bridgeTokens,
      defaultSourceChainId: 1,
      defaultDestinationChainId: 137,
      defaultTokenId: "usdc",
      defaultAmount: "1.25",
      quote: { fee: "0.0012 ETH", eta: "~2 min" },
      onSubmit: async () => {},
    }),
  ],
  [
    "CrossChainBridge (quote pending)",
    React.createElement(CrossChainBridge, {
      chains,
      tokens: bridgeTokens,
      defaultSourceChainId: 1,
      defaultDestinationChainId: "mainnet-beta",
      onSubmit: async () => {},
    }),
  ],
];

for (const [label, el] of bridgeCases) {
  try {
    renderToBody(el);
    const html = globalThis.document.body.innerHTML;
    const text = globalThis.document.body.textContent || "";
    if (!html.includes("Swap source and destination")) {
      throw new Error("missing swap-direction button");
    }
    if (!text.includes("Fee") || !text.includes("ETA") || !text.includes("Amount")) {
      throw new Error("missing fee, ETA, or amount");
    }
    if (label.includes("quoted") && (!text.includes("0.0012 ETH") || !text.includes("~2 min"))) {
      throw new Error("quote was not rendered");
    }
    if (label.includes("pending") && !text.includes("Pending")) {
      throw new Error("pending quote was not rendered");
    }
    allOk = (await runAxe(label)) && allOk;
  } catch (err) {
    console.error(`[ERR ] ${label}: ${err.stack || err.message}`);
    allOk = false;
  }
}

// Enter in ChainSelector's search box must not implicitly submit the bridge.
// jsdom does not perform implicit submission, so this asserts the keydown is
// cancelled. Enter in the amount field stays uncancelled so the form can submit.
try {
  const { createRoot } = await import("react-dom/client");
  const { act } = await import("react");
  const container = document.createElement("div");
  document.body.innerHTML = "";
  document.body.appendChild(container);
  const root = createRoot(container);
  let submits = 0;
  await act(async () => {
    root.render(
      React.createElement(CrossChainBridge, {
        chains,
        tokens: bridgeTokens,
        defaultSourceChainId: 1,
        defaultDestinationChainId: 137,
        defaultTokenId: "usdc",
        defaultAmount: "1.25",
        quote: { fee: "0.0012 ETH", eta: "~2 min" },
        onSubmit: () => {
          submits += 1;
        },
      }),
    );
  });
  const destination = container.querySelector('[aria-label="Destination chain Polygon"]');
  if (!destination) throw new Error("destination button missing");
  await act(async () => {
    destination.click();
  });
  const search = container.querySelector('input[aria-label="Search chains"]');
  if (!search) throw new Error("chain search missing");
  const enter = new window.KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
  });
  search.dispatchEvent(enter);
  if (!enter.defaultPrevented) throw new Error("Enter in chain search was not cancelled");
  if (submits !== 0) throw new Error("chain search submitted the bridge");
  const amount = container.querySelector("#cross-chain-bridge-amount");
  const amountEnter = new window.KeyboardEvent("keydown", {
    key: "Enter",
    bubbles: true,
    cancelable: true,
  });
  amount.dispatchEvent(amountEnter);
  if (amountEnter.defaultPrevented) {
    throw new Error("Enter in the amount field was cancelled");
  }
  root.unmount();
  console.log("[ OK ] chain search Enter does not submit");
} catch (err) {
  console.error(`[ERR ] chain search Enter: ${err.stack || err.message}`);
  allOk = false;
}

// Verify the form-level components independently. They take props that
// the public TokenCreate builds, but we test them in isolation because
// they're the load-bearing ARIA surface.
const { EvmTokenForm } = await import("../registry/w3-kit/token-create/evm-token-form.tsx");
const { SolanaTokenForm } = await import("../registry/w3-kit/token-create/solana-token-form.tsx");
const { ResultCard } = await import("../registry/w3-kit/token-create/result-card.tsx");

const evmErrors = [{ field: "name", message: "Name is required." }];

const extraCases = [
  [
    "EvmTokenForm (with errors)",
    React.createElement(EvmTokenForm, {
      value: {
        name: "",
        symbol: "MTK",
        decimals: 18,
        initialSupply: "1000",
        mintable: true,
        burnable: false,
      },
      onChange: () => {},
      errors: evmErrors,
    }),
  ],
  [
    "SolanaTokenForm (clean)",
    React.createElement(SolanaTokenForm, {
      value: {
        name: "Demo Token",
        symbol: "DEMO",
        decimals: 9,
        initialSupply: "1000000",
        mintAuthority: "renounced",
      },
      onChange: () => {},
    }),
  ],
  [
    "ResultCard (with deploy result)",
    React.createElement(ResultCard, {
      chain: chains[0],
      result: {
        address: "0xAbcdef0000000000000000000000000000000001",
        txHash: "0xfeed00000000000000000000000000000000000000000000000000000000",
      },
    }),
  ],
];

for (const [label, el] of extraCases) {
  try {
    renderToBody(el);
    allOk = (await runAxe(label)) && allOk;
  } catch (err) {
    console.error(`[ERR ] ${label}: ${err.stack || err.message}`);
    allOk = false;
  }
}

process.exit(allOk ? 0 : 1);
