import type { BridgeDraft, BridgeToken } from "./types";

/** Id used to match a token in the list. Prefers `id`, then `symbol`. */
export function bridgeTokenKey(token: Pick<BridgeToken, "id" | "symbol">): string {
  return token.id ?? token.symbol;
}

/**
 * Parse a user-entered amount. Returns null for empty, partial, or non-positive
 * values so the submit button can stay disabled while the user is still typing.
 */
export function parseBridgeAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) return null;
  const amount = Number(trimmed);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

/** Why a draft cannot be submitted, or null when it is ready. */
export function bridgeDraftError(input: BridgeDraft): string | null {
  if (input.sourceChainId == null || input.sourceChainId === "") {
    return "Choose a source chain.";
  }
  if (input.destinationChainId == null || input.destinationChainId === "") {
    return "Choose a destination chain.";
  }
  if (String(input.sourceChainId) === String(input.destinationChainId)) {
    return "Source and destination must differ.";
  }
  if (!input.tokenId) {
    return "Choose a token.";
  }
  if (parseBridgeAmount(input.amount) == null) {
    return "Enter an amount greater than zero.";
  }
  return null;
}
