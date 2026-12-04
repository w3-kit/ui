# Cross-chain bridge

## What is a bridge?

A bridge moves an asset from one chain to another. You lock or burn 10 USDC on Ethereum and, after the bridge has observed that transaction, a matching 10 USDC is minted or unlocked on Polygon. The two chains do not share state, so some other system (a lock-and-mint contract, a liquidity pool, or a messaging protocol) has to carry the proof across.

That system is not this component. Wormhole, Across, CCTP, and a hand-rolled messenger all have different contracts, fees, and finality rules. `<CrossChainBridge />` only collects what those systems need from the user.

## What the user fills in

1. **Source chain.** Where the tokens leave.
2. **Destination chain.** Where the tokens arrive. It must be a different chain. A swap-direction button exchanges the two choices without touching the token or the amount.
3. **Token.** The asset to move. The consumer passes the list, because which tokens a route supports depends on the bridge.
4. **Amount.** A decimal string. The field rejects anything that is not a number as the user types. Zero and empty values stay in the field but cannot be submitted.
5. **Fee and ETA.** Read-only. The consumer passes a `quote` (`{ fee, eta }`) or leaves it empty, in which case both rows say "Pending".

`<ChainSelector />` is the chain picker. It opens from the source or destination button, so search, ecosystem grouping, and the testnet toggle stay in one place.

## What the consumer has to do

The component never talks to a wallet or an RPC.

- `onChange(draft)` fires on mount and whenever the source, destination, token, or amount changes. The first call is the initial quote. Use it to ask your bridge API for a fee and ETA, then pass the result back as `quote`.
- `onSubmit(request)` fires when the user submits a valid draft. `request` contains the resolved `Chain` objects (so you can read `ecosystem`), the chosen token, and the amount string. Sign and send the bridge transaction here. Reject the promise to show `error.message` above the button.
- `bridgeDraftError(draft)` is the same check the button uses. Call it yourself if you quote outside the component.

`request.sourceChain.ecosystem` tells you whether the source side is EVM or Solana. The component does not branch its layout on that field. A USDC field looks the same on both. Your `onSubmit` handler is where viem and the Solana wallet adapter diverge.

## Security considerations

Treat the form as intent, not as authorization. Before you send a transaction, check that the connected wallet is on `request.sourceChain`, that the token address belongs to that chain, and that the amount is still within the user's balance. A quote can go stale between render and submit. If your API returns a new fee at submit time, show it again and ask the user to confirm rather than silently taking a worse price.
