"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Mic2, Plus, Trash2, Upload, Loader2, ShieldAlert } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  PageHeader,
  EmptyState,
  toast,
} from "@ahmedashrafgaber2018/ui";
import { queryKeys } from "@/lib/queryKeys";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import {
  createClonedVoice,
  deleteClonedVoice,
  fetchClonedVoices,
  fetchVoiceConsent,
} from "@/services/voiceExtrasService";
import { ApiError } from "@/lib/api";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export default function ClonedVoicesView() {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const { manage } = useVoicePermission();

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [language, setLanguage] = React.useState<"ar" | "en" | "auto">("ar");
  const [description, setDescription] = React.useState("");
  const [files, setFiles] = React.useState<File[]>([]);
  const [consentChecked, setConsentChecked] = React.useState(false);

  const voicesQuery = useQuery({
    queryKey: queryKeys.voice.voices(),
    queryFn: fetchClonedVoices,
  });

  const consentQuery = useQuery({
    queryKey: queryKeys.voice.voicesConsent(),
    queryFn: fetchVoiceConsent,
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("name", name.trim());
      fd.append("language", language);
      if (description.trim()) fd.append("description", description.trim());
      fd.append("consent_confirmed", "1");
      for (const file of files) {
        fd.append("files", file);
      }
      return createClonedVoice(fd);
    },
    onSuccess: () => {
      toast.success(t("voice.voices.created", "Cloned voice created"));
      setOpen(false);
      setName("");
      setDescription("");
      setFiles([]);
      setConsentChecked(false);
      qc.invalidateQueries({ queryKey: queryKeys.voice.voices() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : t("common.somethingWentWrong", "Request failed");
      toast.error(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteClonedVoice,
    onSuccess: () => {
      toast.success(t("voice.voices.deleted", "Cloned voice deleted"));
      qc.invalidateQueries({ queryKey: queryKeys.voice.voices() });
      qc.invalidateQueries({ queryKey: queryKeys.voice.agents() });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : t("common.somethingWentWrong", "Request failed");
      toast.error(msg);
    },
  });

  const data = voicesQuery.data;
  const voices = data?.voices ?? [];
  const limit = data?.limit ?? 0;
  const canClone = Boolean(data?.can_clone) && manage && voices.length < limit;

  const consentText =
    i18n.language === "ar"
      ? consentQuery.data?.text_ar || consentQuery.data?.text
      : consentQuery.data?.text_en || consentQuery.data?.text;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []).slice(0, 3);
    const tooBig = selected.find((f) => f.size > MAX_FILE_BYTES);
    if (tooBig) {
      toast.error(t("voice.voices.fileTooLarge", "Each audio sample must be 10 MB or smaller"));
      return;
    }
    setFiles(selected);
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title={t("voice.voices.title", "Cloned Voices")}
        description={t(
          "voice.voices.subtitle",
          "Create custom brand voices from short audio samples (available on the Scale plan).",
        )}
        actions={
          <div className="flex items-center gap-3">
            {limit > 0 ? (
              <Badge variant="outline">
                {voices.length} / {limit}
              </Badge>
            ) : null}
            <Button onClick={() => setOpen(true)} disabled={!canClone}>
              <Plus className="h-4 w-4 me-1.5" />
              {t("voice.voices.new", "Clone Voice")}
            </Button>
          </div>
        }
      />

      {!voicesQuery.isLoading && data && !data.can_clone ? (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex items-center gap-3 py-4 text-sm">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
            <span>
              {t(
                "voice.voices.planNotice",
                "Voice cloning is available on the Scale plan (up to 3 custom voices). Contact your account manager to upgrade.",
              )}
            </span>
          </CardContent>
        </Card>
      ) : null}

      {voices.length === 0 ? (
        <EmptyState
          icon={<Mic2 className="h-8 w-8" />}
          title={t("voice.voices.emptyTitle", "No cloned voices yet")}
          description={t(
            "voice.voices.emptyDesc",
            "Upload 1 to 3 clean audio recordings (MP3/WAV/M4A, up to 10 MB each) to clone a custom voice.",
          )}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {voices.map((v) => (
            <Card key={v.voice_id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{v.name}</CardTitle>
                    <CardDescription className="text-xs font-mono mt-0.5">
                      {v.voice_id}
                    </CardDescription>
                  </div>
                  {v.language ? <Badge variant="secondary">{v.language.toUpperCase()}</Badge> : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {v.description ? (
                  <p className="text-xs text-muted-foreground">{v.description}</p>
                ) : null}
                {manage ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(v.voice_id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 me-1.5" />
                    {t("common.delete", "Delete")}
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("voice.voices.new", "Clone Voice")}</DialogTitle>
            <DialogDescription>
              {t(
                "voice.voices.dialogDesc",
                "Upload 1 to 3 clear recordings (≤ 10 MB each). Processing can take up to 90 seconds.",
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("common.name", "Voice name")}</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rgeeb Brand Arabic"
                maxLength={80}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("voice.agents.language", "Language")}</Label>
              <Select value={language} onValueChange={(v) => setLanguage(v as "ar" | "en" | "auto")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ar">Arabic (ar)</SelectItem>
                  <SelectItem value="en">English (en)</SelectItem>
                  <SelectItem value="auto">Auto</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("common.description", "Description (optional)")}</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={300}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("voice.voices.samples", "Audio samples (1–3 files, ≤ 10 MB each)")}</Label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-xs text-muted-foreground hover:bg-muted/40">
                <Upload className="h-4 w-4" />
                <span>
                  {files.length > 0
                    ? files.map((f) => f.name).join(", ")
                    : t("voice.voices.chooseFiles", "Choose audio files (MP3, WAV, M4A)")}
                </span>
                <input
                  type="file"
                  accept="audio/*"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>

            <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
              <p className="text-xs text-muted-foreground">
                {consentText ||
                  t(
                    "voice.voices.defaultConsent",
                    "I confirm I have explicit written consent from the speaker to clone and use this voice.",
                  )}
              </p>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="voice-clone-consent"
                  checked={consentChecked}
                  onCheckedChange={(v) => setConsentChecked(Boolean(v))}
                />
                <Label htmlFor="voice-clone-consent" className="text-xs cursor-pointer">
                  {t("voice.voices.agreeConsent", "I confirm speaker consent")}
                </Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              disabled={
                !name.trim() || files.length === 0 || !consentChecked || createMutation.isPending
              }
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? <Loader2 className="h-4 w-4 me-1.5 animate-spin" /> : null}
              {t("voice.voices.create", "Create Cloned Voice")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
