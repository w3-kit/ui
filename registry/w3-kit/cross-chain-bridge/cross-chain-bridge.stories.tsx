// CSF3-format stories for <CrossChainBridge />.
//
// See `types/storybook.d.ts` for the ambient types. When a consumer installs
// Storybook, this file becomes a standard CSF3 entry.

import type { Meta, StoryObj } from "@storybook/react";
import { CrossChainBridge } from "./cross-chain-bridge";
import { defaultChains } from "../chain-selector/utils";

const demoTokens = [
  { id: "usdc", symbol: "USDC", name: "USD Coin", decimals: 6 },
  { id: "eth", symbol: "ETH", name: "Ether", decimals: 18 },
];

const meta: Meta<typeof CrossChainBridge> = {
  title: "Web3/CrossChainBridge",
  component: CrossChainBridge,
  parameters: { layout: "centered" },
  args: {
    chains: defaultChains,
    tokens: demoTokens,
    defaultSourceChainId: 1,
    defaultDestinationChainId: 137,
    defaultTokenId: "usdc",
    defaultAmount: "1.25",
    quote: { fee: "0.0012 ETH", eta: "~2 min" },
    onSubmit: async () => {},
  },
};

export default meta;
type Story = StoryObj<typeof CrossChainBridge>;

export const Quoted: Story = {
  name: "Quoted fee and ETA",
};

export const PendingQuote: Story = {
  name: "Quote still pending",
  args: { quote: null, defaultAmount: "" },
};
