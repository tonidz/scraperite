"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { button, control, moneyInput } from "../../pricing/product-controls";

type Mode = "default" | "fixed" | "percent";

function SaveButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return <button className={`${button} disabled:opacity-50`} disabled={pending || disabled}>
    {pending ? "Sparar…" : "Spara pris"}
  </button>;
}

export function ProductPriceForm({ save, initialMode, initialAmount, inCatalog }: {
  save: (form: FormData) => Promise<void>;
  initialMode: Mode;
  initialAmount: number | null;
  inCatalog: boolean;
}) {
  const [mode, setMode] = useState(initialMode);
  const [amount, setAmount] = useState(initialAmount === null ? "" : moneyInput(initialAmount));
  const isDefault = mode === "default";
  const isFixed = mode === "fixed";

  return <form action={save} className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
    <label className="min-w-0 text-sm font-medium">Prissättning
      <select className={control} name="mode" value={mode} onChange={(event) => {
        const next = event.target.value as Mode;
        setMode(next);
        setAmount(next === initialMode && initialAmount !== null ? moneyInput(initialAmount) : "");
      }}>
        <option value="default">Följ katalogen</option>
        <option value="fixed" disabled={!inCatalog && initialMode !== "fixed"}>Fast pris</option>
        <option value="percent" disabled={!inCatalog && initialMode !== "percent"}>Procentrabatt</option>
      </select>
    </label>
    {!isDefault && <label className="min-w-0 text-sm font-medium">{isFixed ? "Fast pris (kr exkl. moms)" : "Rabatt (%)"}
      <input className={control} name="amount" inputMode="decimal" maxLength={11} required
        pattern={isFixed ? "[0-9]{1,8}([.,][0-9]{1,2})?" : "([0-9]{1,2}([.,][0-9]{1,2})?|100([.,]0{1,2})?)"}
        value={amount} onChange={(event) => setAmount(event.target.value)} />
    </label>}
    <div className="sm:col-start-3"><SaveButton disabled={isDefault ? initialMode === "default" : !inCatalog} /></div>
  </form>;
}
