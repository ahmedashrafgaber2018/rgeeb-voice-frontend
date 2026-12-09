"use client";

import { useParams } from "next/navigation";
import ShopAdvisorHostedView from "@/views/voice/public/ShopAdvisorHostedView";

export default function PublicShopAdvisorPage() {
  const params = useParams<{ slug: string }>();
  return <ShopAdvisorHostedView slug={params.slug} />;
}
