/**
 * @w3-kit/ui — programmatic entry point.
 */

export { TokenCreate, default as TokenCreateDefault } from "./token-create.js";
export type {
  TokenCreateProps,
  TokenCreateStep,
  StepDescriptor,
  EvmTokenFormData,
  SolanaTokenFormData,
  DeployRequest,
  DeployResult,
  FieldError,
} from "./token-create.js";

export {
  validateEvmTokenForm,
  validateSolanaTokenForm,
  formatBaseUnits,
  EVM_TOKEN_NAME_MAX,
  TOKEN_SYMBOL_MAX,
} from "./token-create.js";

export { ChainSelector, default as ChainSelectorDefault } from "./chain-selector.js";
export type { Chain, ChainEcosystem, ChainSelectorProps } from "./chain-selector.js";

export {
  defaultEvmChains,
  defaultSolanaChains,
  defaultChains,
  explorerTxUrl,
  explorerAddressUrl,
} from "./chain-selector.js";

export { CrossChainBridge, default as CrossChainBridgeDefault } from "./cross-chain-bridge.js";
export type {
  CrossChainBridgeProps,
  BridgeToken,
  BridgeQuote,
  BridgeRequest,
  BridgeDraft,
} from "./cross-chain-bridge.js";
export { bridgeDraftError, parseBridgeAmount, bridgeTokenKey } from "./cross-chain-bridge.js";
