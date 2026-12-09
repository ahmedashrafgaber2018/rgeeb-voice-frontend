"use client";

import { useParams } from "next/navigation";
import AgentEditorView from "@/views/voice/AgentEditorView";

export default function EditAgentPage() {
  const params = useParams<{ id: string }>();
  return <AgentEditorView agentId={params.id} />;
}
