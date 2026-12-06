"use client";

import Image from "next/image";
import { ImageIcon, ZoomIn } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { button, control, moneyInput } from "../../pricing/product-controls";
import styles from "../../admin.module.css";

function SaveButton({ disabled, product }: { disabled: boolean; product: string }) {
  const { pending } = useFormStatus();
  return <button className={`${button} whitespace-nowrap disabled:opacity-50`} disabled={pending || disabled}
    aria-label={`Spara pris för ${product}`}>
    {pending ? "Sparar…" : "Spara"}
  </button>;
}

const thumbnail = "relative grid size-11 shrink-0 place-items-center rounded-lg border border-[#E2D9CF] bg-white";

function ProductImage({ src, name }: { src?: string; name: string }) {
  if (!src) return <span aria-hidden="true" className={`${thumbnail} text-[#9A8D80]`}><ImageIcon size={16} /></span>;

  return <Dialog>
    <DialogTrigger asChild>
      <button type="button" aria-label={`Förstora produktbild för ${name}`}
        className={`${thumbnail} cursor-zoom-in hover:border-[#A44011] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44011]`}>
        <Image src={src} width={44} height={44} loading="lazy" alt="" className="size-full rounded-lg object-contain p-1" />
        <ZoomIn aria-hidden="true" className="absolute -bottom-1 -right-1 size-4 rounded-full border border-[#E2D9CF] bg-white p-0.5 text-[#5E554D]" />
      </button>
    </DialogTrigger>
    <DialogContent aria-describedby={undefined} className="w-[calc(100%-2rem)] max-w-[440px] rounded-2xl bg-white">
      <DialogTitle className="break-words pr-8 leading-tight">{name}</DialogTitle>
      <Image src={src} width={392} height={392} alt={name} className="mx-auto h-auto max-h-[55dvh] w-full object-contain" />
    </DialogContent>
  </Dialog>;
}

export function ProductPriceForm({ save, productId, name, sku, image, catalogPrice, percent, fixed, inCatalog, status }: {
  save: (form: FormData) => Promise<void>;
  productId: string;
  name: string;
  sku?: string;
  image?: string;
  catalogPrice: ReactNode;
  percent: number | null;
  fixed: number | null;
  inCatalog: boolean;
  status?: { message: string; saved: boolean };
}) {
  const initialPercent = percent === null ? "" : moneyInput(percent);
  const initialFixed = fixed === null ? "" : moneyInput(fixed);
  const [percentInput, setPercentInput] = useState(initialPercent);
  const [fixedInput, setFixedInput] = useState(initialFixed);
  const formId = `price-${productId}`;
  const hasPercent = percentInput.trim() !== "";
  const hasFixed = fixedInput.trim() !== "";
  const both = hasPercent && hasFixed;
  const changed = percentInput !== initialPercent || fixedInput !== initialFixed;
  const canEdit = inCatalog || percent !== null || fixed !== null;
  const message = both ? "Fyll i ett av prisfälten." : status?.message;

  return <tr id={productId} role="row" className="grid min-w-0 scroll-mt-6 grid-cols-2 gap-3 p-3 sm:table-row sm:p-0">
    <th scope="row" role="rowheader" className="col-span-2 !p-0 text-left [overflow-wrap:anywhere] sm:!p-3">
      <div className="flex items-center gap-3">
        <ProductImage src={image} name={name} />
        <div className="min-w-0">
          <strong className="block">{name}</strong>
          {sku && <span className={`${styles.muted} block font-normal`}>{sku}</span>}
        </div>
      </div>
    </th>
    <td role="cell" className="col-span-2 !p-0 [overflow-wrap:anywhere] sm:!p-3">{catalogPrice}</td>
    <td role="cell" className="min-w-0 !p-0 sm:w-[18%] sm:!p-3">
      <label className="block text-sm">
        <span className="sm:sr-only">Rabatt (%)<span className="sr-only"> för {name}</span></span>
        <input form={formId} className={`${control} text-base disabled:bg-[#F6F3EF] sm:!mt-0 sm:!min-h-10 sm:text-sm`} name="percent" inputMode="decimal" maxLength={6}
          pattern="[0-9]{1,3}([.,][0-9]{1,2})?" placeholder="–" disabled={!canEdit}
          value={percentInput} onChange={(event) => setPercentInput(event.target.value)} />
      </label>
    </td>
    <td role="cell" className="min-w-0 !p-0 sm:w-[20%] sm:!p-3">
      <label className="block text-sm">
        <span className="sm:sr-only">Fast pris (kr)<span className="sr-only"> för {name}</span></span>
        <input form={formId} className={`${control} text-base disabled:bg-[#F6F3EF] sm:!mt-0 sm:!min-h-10 sm:text-sm`} name="fixed" inputMode="decimal" maxLength={11}
          pattern="[0-9]{1,8}([.,][0-9]{1,2})?" placeholder="–" disabled={!canEdit}
          value={fixedInput} onChange={(event) => setFixedInput(event.target.value)} />
      </label>
    </td>
    <td role="cell" className="col-span-2 !p-0 sm:!p-3">
      <form id={formId} action={save} className="grid justify-items-end sm:justify-items-start">
        {canEdit && <SaveButton product={name} disabled={!changed || both || (!inCatalog && (hasFixed || hasPercent))} />}
        {message && <p role={!both && status?.saved ? "status" : "alert"} className="mt-1 text-xs">{message}</p>}
      </form>
    </td>
  </tr>;
}
