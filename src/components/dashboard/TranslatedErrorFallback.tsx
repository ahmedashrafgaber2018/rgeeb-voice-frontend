"use client";

import * as React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, Card, CardContent } from "@ahmedashrafgaber2018/ui";

export interface TranslatedErrorFallbackProps {
  error?: Error | unknown;
  reset?: () => void;
  title?: string;
}

export default function TranslatedErrorFallback({ error, reset, title }: TranslatedErrorFallbackProps) {
  const { t } = useTranslation();
  const message =
    error instanceof Error ? error.message : t("common.somethingWentWrong", "Something went wrong");

  return (
    <Card className="mx-auto max-w-lg my-10 border-destructive/30">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <AlertCircle className="h-10 w-10 text-destructive" />
        <h3 className="text-base font-semibold">
          {title ?? t("common.loadError", "Could not load this view")}
        </h3>
        <p className="text-xs text-muted-foreground max-w-md">{message}</p>
        {reset ? (
          <Button variant="outline" size="sm" onClick={reset} className="mt-2 gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            {t("common.retry", "Retry")}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
