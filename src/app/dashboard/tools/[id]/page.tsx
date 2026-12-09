"use client";

import { useParams } from "next/navigation";
import ToolEditorView from "@/views/voice/ToolEditorView";

export default function EditToolPage() {
  const params = useParams<{ id: string }>();
  return <ToolEditorView toolId={params.id} />;
}
