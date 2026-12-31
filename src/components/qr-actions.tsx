"use client";

import { useTransition } from "react";
import { createTableQrAction } from "@/modules/restaurants/qr-actions";

export function CreateQrButton({ restaurantId, tableId }: { restaurantId: string; tableId: string }) {
  const [pending, startTransition] = useTransition();
  return <button className="button-secondary" disabled={pending} onClick={() => startTransition(async () => {
    const result = await createTableQrAction(restaurantId, tableId);
    if (result.error) window.alert(result.error);
  })}>{pending ? "Creating…" : "Generate QR"}</button>;
}
