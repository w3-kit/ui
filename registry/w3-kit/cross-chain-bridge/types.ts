/**
 * Public types for <CrossChainBridge />.
 *
 * The component is presentational. It collects a source chain, a destination
 * chain, a token, and an amount, then hands that draft to the consumer.
 * Quoting a fee and moving funds both happen outside this component.
 */

import type { Chain } from "../chain-selector/types";

export interface BridgeToken {
  /** Stable id. Falls back to `symbol` when omitted. */
  id?: string;
  symbol: string;
  name: string;
  /** Image URL or React node rendered beside the symbol. */
  icon?: string | React.ReactNode;
  decimals?: number;
}

export interface BridgeQuote {
  /** Display fee, for example "0.001 ETH". The component does not calculate it. */
  fee: string;
  /** Display arrival estimate, for example "~2 min". */
  eta: string;
}

/** Current form values. Passed to `onChange` so the consumer can refresh `quote`. */
export interface BridgeDraft {
  sourceChainId?: number | string;
  destinationChainId?: number | string;
  tokenId?: string;
  amount: string;
}

/** Valid draft passed to `onSubmit`. Chains and token are resolved objects. */
export interface BridgeRequest {
  sourceChain: Chain;
  destinationChain: Chain;
  token: BridgeToken;
  amount: string;
}

export interface CrossChainBridgeProps {
  /** Chains offered for both source and destination. Same shape as <ChainSelector />. */
  chains: Chain[];
  /** Tokens the user can bridge. */
  tokens: BridgeToken[];
  defaultSourceChainId?: number | string;
  defaultDestinationChainId?: number | string;
  /** `BridgeToken.id`, or `symbol` when `id` is omitted. */
  defaultTokenId?: string;
  defaultAmount?: string;
  /** Consumer-supplied quote. Omit it until a quote exists; the UI shows "Pending". */
  quote?: BridgeQuote | null;
  /** Fired when the draft changes so the consumer can refresh `quote`. */
  onChange?: (draft: BridgeDraft) => void;
  /** Bridge the current draft. A rejection is shown as an alert. */
  onSubmit: (request: BridgeRequest) => void | Promise<void>;
  loading?: boolean;
  className?: string;
}
