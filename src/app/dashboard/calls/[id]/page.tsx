"use client";

import { useParams } from "next/navigation";
import { CallDetailView } from "@/views/voice/CallDetailView";

export default function CallDetailPage() {
  const params = useParams<{ id: string }>();
  return <CallDetailView id={params.id} />;
}
