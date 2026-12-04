// Re-export from the staged source folder.
export { CrossChainBridge, default } from "./components/cross-chain-bridge/cross-chain-bridge.js";
export type {
  CrossChainBridgeProps,
  BridgeToken,
  BridgeQuote,
  BridgeRequest,
  BridgeDraft,
} from "./components/cross-chain-bridge/types.js";

export {
  bridgeTokenKey,
  parseBridgeAmount,
  bridgeDraftError,
} from "./components/cross-chain-bridge/utils.js";
