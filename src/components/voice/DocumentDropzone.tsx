"use client";

import * as React from "react";
import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { UploadCloud, FileText, CheckCircle2, AlertCircle, X, Loader2 } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Progress } from "@ahmedashrafgaber2018/ui";
import { toast } from "sonner";
import { uploadVoiceDocument, voiceErrorMessage } from "@/services/voiceService";
import { formatBytes } from "@/lib/voice/format";
import type { VoiceAgent, VoiceDocument } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface DocumentDropzoneProps {
  agents: VoiceAgent[];
  defaultAgentIds?: string[];
  maxMb: number;
  maxCount: number;
  currentCount: number;
  onUploaded: (doc: VoiceDocument) => void;
  disabled?: boolean;
  className?: string;
}

interface UploadTask {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "success" | "error";
  error?: string;
}

const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt"];
const ACCEPTED_MIMES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

export function DocumentDropzone({
  agents,
  defaultAgentIds = [],
  maxMb,
  maxCount,
  currentCount,
  onUploaded,
  disabled = false,
  className,
}: DocumentDropzoneProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [selectedAgentIds, setSelectedAgentIds] = useState<string[]>(defaultAgentIds);

  const isLimitReached = currentCount >= maxCount;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || disabled || isLimitReached) return;

    const fileArray = Array.from(files);

    if (currentCount + fileArray.length > maxCount) {
      toast.error(
        t("voice.knowledge.tooMany", "You have reached the maximum allowed documents limit."),
      );
      return;
    }

    const newTasks: UploadTask[] = [];

    for (const file of fileArray) {
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      if (!ACCEPTED_EXTENSIONS.includes(ext) && !ACCEPTED_MIMES.includes(file.type)) {
        toast.error(
          t("voice.knowledge.uploadFailed", "Unsupported file type: {{name}}", {
            name: file.name,
          }),
        );
        continue;
      }

      const sizeMb = file.size / (1024 * 1024);
      if (sizeMb > maxMb) {
        toast.error(
          t("voice.knowledge.tooLarge", "{{name}} is larger than {{max}} MB", {
            name: file.name,
            max: maxMb,
          }),
        );
        continue;
      }

      newTasks.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        progress: 0,
        status: "uploading",
      });
    }

    if (newTasks.length === 0) return;

    setTasks((prev) => [...prev, ...newTasks]);

    // Upload in parallel up to 5
    for (const task of newTasks) {
      uploadVoiceDocument(task.file, selectedAgentIds, (progress) => {
        setTasks((prev) =>
          prev.map((tItem) => (tItem.id === task.id ? { ...tItem, progress } : tItem)),
        );
      })
        .then((doc) => {
          setTasks((prev) =>
            prev.map((tItem) =>
              tItem.id === task.id ? { ...tItem, status: "success", progress: 100 } : tItem,
            ),
          );
          onUploaded(doc);
          toast.success(
            t("voice.knowledge.ready", "{{name}} uploaded successfully.", {
              name: task.file.name,
            }),
          );
        })
        .catch((err) => {
          const message = voiceErrorMessage(err, (k, d) => t(k, d));
          setTasks((prev) =>
            prev.map((tItem) =>
              tItem.id === task.id ? { ...tItem, status: "error", error: message } : tItem,
            ),
          );
          toast.error(message);
        });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || isLimitReached) return;
    handleFiles(e.dataTransfer.files);
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((tItem) => tItem.id !== id));
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !isLimitReached) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (!disabled && !isLimitReached) {
            fileInputRef.current?.click();
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed transition-all cursor-pointer select-none text-center",
          isDragOver
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-muted/30 bg-card",
          (disabled || isLimitReached) &&
            "opacity-60 cursor-not-allowed hover:border-border hover:bg-card",
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt"
          className="hidden"
          disabled={disabled || isLimitReached}
          onChange={(e) => {
            handleFiles(e.target.files);
            if (e.target) e.target.value = "";
          }}
        />

        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
          <UploadCloud className="w-6 h-6" />
        </div>

        <h3 className="font-semibold text-foreground text-sm sm:text-base">
          {t("voice.knowledge.dropHere", "Drop PDF, Word or text files here")}
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          {t("voice.knowledge.orBrowse", "or click to browse from your device")}
        </p>
        <p className="text-[11px] text-muted-foreground/80 mt-2">
          {t(
            "voice.knowledge.accepted",
            "Supported formats: PDF, DOCX, TXT · Up to {{max}} MB per file",
            { max: maxMb },
          )}
        </p>

        {isLimitReached && (
          <p className="text-xs text-status-warning font-medium mt-2">
            {t("voice.knowledge.tooMany", "Knowledge base document limit reached.")}
          </p>
        )}
      </div>

      {tasks.length > 0 && (
        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card text-xs"
            >
              <FileText className="w-4 h-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-foreground truncate">{task.file.name}</span>
                  <span className="text-muted-foreground text-[11px]">
                    {formatBytes(task.file.size)}
                  </span>
                </div>
                <Progress value={task.progress} className="h-1.5" />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {task.status === "uploading" && (
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                )}
                {task.status === "success" && (
                  <CheckCircle2 className="w-4 h-4 text-status-success" />
                )}
                {task.status === "error" && <AlertCircle className="w-4 h-4 text-destructive" />}
                <button
                  type="button"
                  onClick={() => removeTask(task.id)}
                  className="text-muted-foreground hover:text-foreground p-0.5"
                  aria-label={t("common.delete", "Dismiss")}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
