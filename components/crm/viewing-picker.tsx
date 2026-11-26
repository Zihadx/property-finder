"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { bookableDays, slotsFor } from "@/lib/crm/viewing-slots";
import { formatSlotLabel } from "@/lib/crm/time";
import { useAppSelector } from "@/redux/hooks";
import { useNow } from "@/lib/crm/use-crm";

export interface PickerValue {
  dateKey?: string;
  slot?: string;
}

/**
 * Date strip + slot grid. Slots already held by the same advisor are disabled,
 * so a double-booking can't be requested in the first place.
 */
export function ViewingPicker({
  agentId,
  value,
  onChange,
  ignoreViewingId,
}: {
  agentId: string;
  value: PickerValue;
  onChange: (v: PickerValue) => void;
  ignoreViewingId?: string;
}) {
  const viewings = useAppSelector((s) => s.crm.viewings);
  const now = useNow(30_000);
  const days = React.useMemo(() => bookableDays(now), [now]);
  const slots = value.dateKey ? slotsFor(value.dateKey, agentId, viewings, now, ignoreViewingId) : [];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="ledger-label mb-2">Choose a day</p>
        <div role="radiogroup" aria-label="Viewing day" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {days.map(({ key, date, closed }) => {
            const selected = value.dateKey === key;
            const allGone = !closed && slotsFor(key, agentId, viewings, now, ignoreViewingId).every((s) => s.disabled);
            const disabled = closed || allGone;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChange({ dateKey: key, slot: undefined })}
                className={cn(
                  "flex w-[3.75rem] shrink-0 flex-col items-center rounded-[var(--radius-md)] border px-2 py-2.5 text-center transition-colors",
                  selected ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground",
                  disabled && "cursor-not-allowed opacity-40 hover:border-border-strong",
                )}
                title={closed ? "Advisors are off on Fridays" : allGone ? "Fully booked" : undefined}
              >
                <span className="text-[0.625rem] uppercase tracking-wider opacity-70">{date.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                <span className="ledger-value text-lg leading-tight">{date.getDate()}</span>
                <span className="text-[0.625rem] uppercase tracking-wider opacity-70">{date.toLocaleDateString("en-GB", { month: "short" })}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="ledger-label mb-2">Choose a time</p>
        {value.dateKey ? (
          <div role="radiogroup" aria-label="Viewing time" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {slots.map(({ slot, disabled, reason }) => {
              const selected = value.slot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => onChange({ ...value, slot })}
                  className={cn(
                    "h-11 rounded-[var(--radius-sm)] border text-sm transition-colors",
                    selected ? "border-foreground bg-foreground text-background" : "border-border-strong bg-surface hover:border-foreground",
                    disabled && "cursor-not-allowed text-muted-foreground line-through opacity-50 hover:border-border-strong",
                  )}
                  title={reason === "taken" ? "Already booked" : reason === "past" ? "Too soon" : undefined}
                >
                  {formatSlotLabel(slot)}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Pick a day to see open times.</p>
        )}
      </div>
    </div>
  );
}
