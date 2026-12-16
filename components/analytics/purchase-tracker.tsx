"use client";

import { useEffect } from "react";
import { analyticsReadyEvent, sendPurchaseEvent, type PurchaseAnalytics } from "@/lib/analytics";

export function PurchaseTracker({ purchase }: { purchase: PurchaseAnalytics }) {
  const transactionId = purchase.transactionId;
  useEffect(() => {
    const send = () => sendPurchaseEvent(purchase);
    send();
    window.addEventListener(analyticsReadyEvent, send);
    return () => window.removeEventListener(analyticsReadyEvent, send);
  }, [purchase, transactionId]);
  return null;
}
