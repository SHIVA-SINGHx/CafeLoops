"use client";

import { useTransition } from "react";
import { toggleRewardCampaignAction } from "@/modules/restaurants/campaign-actions";

export function CampaignActionButton({ restaurantId, campaignId, status }: { restaurantId: string; campaignId: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const paused = status === "PAUSED";
  return <button className="button-quiet" disabled={pending || status === "ENDED"} onClick={() => startTransition(async () => {
    const result = await toggleRewardCampaignAction(restaurantId, campaignId);
    if (result.error) window.alert(result.error);
  })}>{pending ? "Saving…" : status === "ENDED" ? "Ended" : paused ? "Resume" : "Pause"}</button>;
}
