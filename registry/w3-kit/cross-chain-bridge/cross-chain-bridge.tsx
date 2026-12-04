"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRightLeft, ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChainSelector } from "../chain-selector/chain-selector";
import type { Chain } from "../chain-selector/types";
import type { BridgeDraft, BridgeRequest, BridgeToken, CrossChainBridgeProps } from "./types";
import { bridgeDraftError, bridgeTokenKey, parseBridgeAmount } from "./utils";

const fieldLabel =
  "mb-1.5 text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500";

function findChain(chains: Chain[], chainId: number | string | undefined): Chain | undefined {
  if (chainId == null || chainId === "") return undefined;
  return chains.find((chain) => String(chain.chainId) === String(chainId));
}

function ChainMark({ chain }: { chain: Chain }) {
  if (typeof chain.icon === "string") {
    return (
      <img
        src={chain.icon}
        alt=""
        width={20}
        height={20}
        className="h-5 w-5 shrink-0 rounded-full"
      />
    );
  }
  if (chain.icon) {
    return <span className="shrink-0">{chain.icon}</span>;
  }
  return (
    <span
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
      style={{ background: chain.color ?? "#888" }}
      aria-hidden="true"
    >
      {chain.symbol?.slice(0, 2) ?? chain.name.slice(0, 2)}
    </span>
  );
}

function TokenMark({ token }: { token: BridgeToken }) {
  if (typeof token.icon === "string") {
    return (
      <img
        src={token.icon}
        alt=""
        width={20}
        height={20}
        className="h-5 w-5 shrink-0 rounded-full"
      />
    );
  }
  if (token.icon) return <span className="shrink-0">{token.icon}</span>;
  return (
    <span
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[9px] font-bold text-gray-600 dark:bg-gray-700 dark:text-gray-300"
      aria-hidden="true"
    >
      {token.symbol.slice(0, 2)}
    </span>
  );
}

export function CrossChainBridge({
  chains,
  tokens,
  defaultSourceChainId,
  defaultDestinationChainId,
  defaultTokenId,
  defaultAmount = "",
  quote,
  onChange,
  onSubmit,
  loading = false,
  className,
}: CrossChainBridgeProps) {
  const [sourceChainId, setSourceChainId] = useState<number | string | undefined>(
    () => defaultSourceChainId ?? chains[0]?.chainId,
  );
  const [destinationChainId, setDestinationChainId] = useState<number | string | undefined>(() => {
    if (defaultDestinationChainId != null) return defaultDestinationChainId;
    const source = defaultSourceChainId ?? chains[0]?.chainId;
    return chains.find((chain) => String(chain.chainId) !== String(source))?.chainId ?? source;
  });
  const [tokenId, setTokenId] = useState<string | undefined>(
    () => defaultTokenId ?? (tokens[0] ? bridgeTokenKey(tokens[0]) : undefined),
  );
  const [amount, setAmount] = useState(defaultAmount);
  const [open, setOpen] = useState<"source" | "destination" | "token" | null>(null);
  const [pending, setPending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const draft: BridgeDraft = { sourceChainId, destinationChainId, tokenId, amount };

  useEffect(() => {
    setSubmitError(null);
    onChangeRef.current?.({ sourceChainId, destinationChainId, tokenId, amount });
  }, [sourceChainId, destinationChainId, tokenId, amount]);

  const sourceChain = findChain(chains, sourceChainId);
  const destinationChain = findChain(chains, destinationChainId);
  const token = tokens.find((item) => bridgeTokenKey(item) === tokenId);
  const problem = bridgeDraftError(draft);
  const request: BridgeRequest | null =
    problem || !sourceChain || !destinationChain || !token
      ? null
      : { sourceChain, destinationChain, token, amount };
  const busy = loading || pending;
  const showProblem =
    problem != null &&
    (amount.trim() !== "" ||
      (sourceChainId != null &&
        destinationChainId != null &&
        String(sourceChainId) === String(destinationChainId)));

  const swapDirection = () => {
    setSourceChainId(destinationChainId);
    setDestinationChainId(sourceChainId);
    setOpen(null);
  };

  const handleSubmit = async () => {
    if (!request || busy) return;
    setPending(true);
    setSubmitError(null);
    try {
      await onSubmit(request);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Bridge failed.");
    } finally {
      setPending(false);
    }
  };

  const chainButton = (which: "source" | "destination", chain: Chain | undefined) => {
    const label = which === "source" ? "Source" : "Destination";
    return (
      <div className="min-w-0">
        <p className={fieldLabel}>{label}</p>
        <button
          type="button"
          aria-expanded={open === which}
          aria-label={
            chain ? `${label} chain ${chain.name}` : `Choose a ${label.toLowerCase()} chain`
          }
          onClick={() => setOpen(open === which ? null : which)}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-left text-sm font-medium transition-colors hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600",
            chain ? "text-gray-900 dark:text-gray-100" : "text-gray-400 dark:text-gray-500",
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {chain ? (
              <>
                <ChainMark chain={chain} />
                <span className="truncate">{chain.name}</span>
              </>
            ) : (
              "Select"
            )}
          </span>
          <ChevronDown
            size={14}
            className={cn(
              "shrink-0 text-gray-400 transition-transform",
              open === which && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      </div>
    );
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
      onKeyDown={(event) => {
        // ChainSelector's search box is inside this form. Enter in that field
        // would implicitly submit the bridge and send the old destination.
        // Enter in the amount field is the one keypress that should submit.
        if (event.key !== "Enter") return;
        if (!(event.target instanceof HTMLInputElement)) return;
        if (event.target.id === "cross-chain-bridge-amount") return;
        event.preventDefault();
      }}
      aria-busy={busy}
      className={cn(
        "w-full max-w-sm overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950",
        className,
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
        <ArrowRightLeft size={18} className="text-gray-900 dark:text-gray-100" aria-hidden="true" />
        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Bridge</h2>
      </div>

      <div className="flex flex-col gap-4 p-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          {chainButton("source", sourceChain)}
          <button
            type="button"
            onClick={swapDirection}
            aria-label="Swap source and destination"
            className="mb-0.5 flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
          >
            <ArrowRightLeft size={16} className="text-gray-500" aria-hidden="true" />
          </button>
          {chainButton("destination", destinationChain)}
        </div>

        {open === "source" && (
          <ChainSelector
            chains={chains}
            selectedChainId={sourceChainId}
            onSelect={(chainId) => {
              setSourceChainId(chainId);
              setOpen(null);
            }}
            searchable
            className="max-w-none"
          />
        )}
        {open === "destination" && (
          <ChainSelector
            chains={chains}
            selectedChainId={destinationChainId}
            onSelect={(chainId) => {
              setDestinationChainId(chainId);
              setOpen(null);
            }}
            searchable
            className="max-w-none"
          />
        )}

        <div>
          <p id="cross-chain-bridge-token-label" className={fieldLabel}>
            Token
          </p>
          <div className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={open === "token"}
              aria-label={token ? `Token, ${token.symbol}` : "Choose a token"}
              onClick={() => setOpen(open === "token" ? null : "token")}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-left text-sm font-medium transition-colors hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600",
                token ? "text-gray-900 dark:text-gray-100" : "text-gray-400 dark:text-gray-500",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                {token ? (
                  <>
                    <TokenMark token={token} />
                    <span className="truncate">
                      {token.symbol}
                      <span className="ml-1.5 text-xs font-normal text-gray-400 dark:text-gray-500">
                        {token.name}
                      </span>
                    </span>
                  </>
                ) : (
                  "Select token"
                )}
              </span>
              <ChevronDown
                size={14}
                className={cn(
                  "shrink-0 text-gray-400 transition-transform",
                  open === "token" && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>
            {open === "token" && (
              <div
                role="listbox"
                aria-labelledby="cross-chain-bridge-token-label"
                className="absolute left-0 right-0 z-10 mt-1.5 flex flex-col gap-0.5 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900"
              >
                {tokens.map((item) => {
                  const key = bridgeTokenKey(item);
                  const selected = key === tokenId;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setTokenId(key);
                        setOpen(null);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium",
                        selected
                          ? "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100"
                          : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800/50",
                      )}
                    >
                      <TokenMark token={item} />
                      <span className="min-w-0 flex-1 truncate">
                        {item.symbol}{" "}
                        <span className="text-xs font-normal text-gray-400 dark:text-gray-500">
                          {item.name}
                        </span>
                      </span>
                    </button>
                  );
                })}
                {tokens.length === 0 && (
                  <p className="px-3 py-2 text-sm text-gray-400">No tokens</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="cross-chain-bridge-amount" className={fieldLabel}>
            Amount
          </label>
          <input
            id="cross-chain-bridge-amount"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            autoComplete="off"
            value={amount}
            aria-invalid={amount.trim() !== "" && parseBridgeAmount(amount) == null}
            onChange={(event) => {
              const next = event.target.value;
              if (next === "" || /^\d*\.?\d*$/.test(next)) setAmount(next);
            }}
            className={cn(
              "w-full rounded-xl border border-gray-200 bg-transparent px-3.5 py-2.5 text-lg font-medium tabular-nums text-gray-900 placeholder:text-gray-300",
              "focus:border-gray-300 focus:outline-none dark:border-gray-700 dark:text-gray-100 dark:placeholder:text-gray-600 dark:focus:border-gray-600",
            )}
          />
        </div>

        <dl
          aria-live="polite"
          className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 px-3 py-2.5 dark:bg-gray-900"
        >
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Fee
            </dt>
            <dd className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
              {quote?.fee ?? "Pending"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-400 dark:text-gray-500">
              ETA
            </dt>
            <dd className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100">
              {quote?.eta ?? "Pending"}
            </dd>
          </div>
        </dl>

        {showProblem && problem && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {problem}
          </p>
        )}
        {submitError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={!request || busy}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all",
            "bg-gray-900 text-white hover:bg-gray-800 active:scale-[0.98] dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100",
            (!request || busy) && "pointer-events-none opacity-50",
          )}
        >
          {busy ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Bridging...
            </>
          ) : (
            "Bridge"
          )}
        </button>
      </div>
    </form>
  );
}

export default CrossChainBridge;
