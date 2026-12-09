"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { PhoneCall } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { useVoiceEntitlement } from "@/hooks/useVoiceEntitlement";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { OutboundCallDialog } from "@/components/voice/OutboundCallDialog";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface OutboundCallButtonProps {
  phone?: string;
  context?: string;
  size?: "sm" | "default" | "icon";
  variant?: "outline" | "default" | "ghost";
  className?: string;
}

export function OutboundCallButton({
  phone,
  context,
  size = "sm",
  variant = "outline",
  className,
}: OutboundCallButtonProps) {
  const { t } = useTranslation();
  const { owned } = useVoiceEntitlement();
  const { canManage } = useVoicePermission();
  const [open, setOpen] = React.useState(false);

  // Hidden unless tenant owns Voice AI add-on and has management permission
  if (!owned || !canManage) return null;

  return (
    <>
      <Button
        size={size}
        variant={variant}
        className={cn(
          "gap-1.5 text-xs border-primary/30 text-primary hover:bg-primary/10 hover:text-primary",
          className,
        )}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        title={t("voice.outbound.button", "Call Manager with AI Voice Agent")}
      >
        <PhoneCall className="w-3.5 h-3.5 text-primary" />
        {size !== "icon" && <span>{t("voice.outbound.button", "AI Call")}</span>}
      </Button>

      <OutboundCallDialog
        open={open}
        onOpenChange={setOpen}
        defaultPhone={phone}
        defaultContext={context}
      />
    </>
  );
}
