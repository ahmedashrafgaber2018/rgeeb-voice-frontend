"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shield, Key } from "lucide-react";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ahmedashrafgaber2018/ui";
import { SecretField } from "@/components/voice/SecretField";
import type { VoiceToolAuth, VoiceToolAuthType } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface ToolAuthFieldsProps {
  initialAuth?: VoiceToolAuth;
  onChange: (auth?: VoiceToolAuth) => void;
  disabled?: boolean;
  className?: string;
}

export function ToolAuthFields({
  initialAuth = { type: "none" },
  onChange,
  disabled = false,
  className,
}: ToolAuthFieldsProps) {
  const { t } = useTranslation();

  const [authType, setAuthType] = useState<VoiceToolAuthType>(initialAuth.type);
  const [tokenValue, setTokenValue] = useState<string>(
    initialAuth.type === "bearer" || initialAuth.type === "api_key" ? initialAuth.token : "",
  );
  const [username, setUsername] = useState<string>(
    initialAuth.type === "basic" ? initialAuth.username : "",
  );
  const [password, setPassword] = useState<string>(
    initialAuth.type === "basic" ? initialAuth.password : "",
  );
  const [headerName, setHeaderName] = useState<string>(
    initialAuth.type === "api_key" ? initialAuth.header : "X-API-Key",
  );

  const [isTokenReplaced, setIsTokenReplaced] = useState(false);
  const [isPasswordReplaced, setIsPasswordReplaced] = useState(false);

  const emitChange = (
    nextType: VoiceToolAuthType,
    token: string,
    user: string,
    pass: string,
    hdr: string,
    tokenReplaced: boolean,
    passReplaced: boolean,
  ) => {
    if (nextType === "none") {
      onChange({ type: "none" });
      return;
    }

    if (nextType === "bearer") {
      // If token is masked and untouched, don't send auth object or send undefined to keep unchanged
      if (!tokenReplaced && token.includes("••••")) {
        onChange(undefined);
        return;
      }
      onChange({ type: "bearer", token });
      return;
    }

    if (nextType === "basic") {
      if (!passReplaced && pass.includes("••••")) {
        onChange(undefined);
        return;
      }
      onChange({ type: "basic", username: user, password: pass });
      return;
    }

    if (nextType === "api_key") {
      if (!tokenReplaced && token.includes("••••")) {
        onChange(undefined);
        return;
      }
      onChange({ type: "api_key", header: hdr, token });
      return;
    }
  };

  const handleTypeChange = (nextType: VoiceToolAuthType) => {
    setAuthType(nextType);
    emitChange(
      nextType,
      tokenValue,
      username,
      password,
      headerName,
      isTokenReplaced,
      isPasswordReplaced,
    );
  };

  return (
    <div
      className={cn(
        "space-y-4 p-5 sm:p-6 rounded-2xl border border-border bg-card shadow-xs",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Shield className="w-4 h-4 text-primary" />
        <h4 className="font-semibold text-sm text-foreground">
          {t("voice.tools.auth.title", "Authentication Method")}
        </h4>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="auth-type-select">{t("voice.tools.auth.type", "Auth Type")}</Label>
        <Select
          value={authType}
          onValueChange={(val) => handleTypeChange(val as VoiceToolAuthType)}
          disabled={disabled}
        >
          <SelectTrigger id="auth-type-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t("voice.tools.auth.none", "None (No Auth)")}</SelectItem>
            <SelectItem value="bearer">{t("voice.tools.auth.bearer", "Bearer Token")}</SelectItem>
            <SelectItem value="api_key">
              {t("voice.tools.auth.api_key", "API Key Header")}
            </SelectItem>
            <SelectItem value="basic">{t("voice.tools.auth.basic", "Basic Auth")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {authType === "bearer" && (
        <div className="space-y-1.5 pt-2">
          {tokenValue.includes("••••") ? (
            <SecretField
              id="bearer-token"
              label={t("voice.tools.token", "Bearer Token")}
              value={tokenValue}
              masked={true}
              onReplace={(next) => {
                setTokenValue(next);
                setIsTokenReplaced(true);
                emitChange(
                  authType,
                  next,
                  username,
                  password,
                  headerName,
                  true,
                  isPasswordReplaced,
                );
              }}
              disabled={disabled}
            />
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="bearer-token">{t("voice.tools.token", "Bearer Token")}</Label>
              <Input
                id="bearer-token"
                type="password"
                value={tokenValue}
                onChange={(e) => {
                  setTokenValue(e.target.value);
                  setIsTokenReplaced(true);
                  emitChange(
                    authType,
                    e.target.value,
                    username,
                    password,
                    headerName,
                    true,
                    isPasswordReplaced,
                  );
                }}
                placeholder="eyJh..."
                disabled={disabled}
                className="font-mono text-xs"
              />
            </div>
          )}
        </div>
      )}

      {authType === "api_key" && (
        <div className="grid gap-3 sm:grid-cols-2 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="api-key-header">{t("voice.tools.apiKeyHeader", "Header Name")}</Label>
            <Input
              id="api-key-header"
              value={headerName}
              onChange={(e) => {
                setHeaderName(e.target.value);
                emitChange(
                  authType,
                  tokenValue,
                  username,
                  password,
                  e.target.value,
                  isTokenReplaced,
                  isPasswordReplaced,
                );
              }}
              placeholder="X-API-Key"
              disabled={disabled}
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            {tokenValue.includes("••••") ? (
              <SecretField
                id="api-key-token"
                label={t("voice.tools.token", "API Key Value")}
                value={tokenValue}
                masked={true}
                onReplace={(next) => {
                  setTokenValue(next);
                  setIsTokenReplaced(true);
                  emitChange(
                    authType,
                    next,
                    username,
                    password,
                    headerName,
                    true,
                    isPasswordReplaced,
                  );
                }}
                disabled={disabled}
              />
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="api-key-token">{t("voice.tools.token", "API Key Value")}</Label>
                <Input
                  id="api-key-token"
                  type="password"
                  value={tokenValue}
                  onChange={(e) => {
                    setTokenValue(e.target.value);
                    setIsTokenReplaced(true);
                    emitChange(
                      authType,
                      e.target.value,
                      username,
                      password,
                      headerName,
                      true,
                      isPasswordReplaced,
                    );
                  }}
                  placeholder="key_..."
                  disabled={disabled}
                  className="font-mono text-xs"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {authType === "basic" && (
        <div className="grid gap-3 sm:grid-cols-2 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="basic-username">{t("voice.tools.username", "Username")}</Label>
            <Input
              id="basic-username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                emitChange(
                  authType,
                  tokenValue,
                  e.target.value,
                  password,
                  headerName,
                  isTokenReplaced,
                  isPasswordReplaced,
                );
              }}
              disabled={disabled}
              className="text-xs"
            />
          </div>

          <div className="space-y-1.5">
            {password.includes("••••") ? (
              <SecretField
                id="basic-password"
                label={t("voice.tools.password", "Password")}
                value={password}
                masked={true}
                onReplace={(next) => {
                  setPassword(next);
                  setIsPasswordReplaced(true);
                  emitChange(
                    authType,
                    tokenValue,
                    username,
                    next,
                    headerName,
                    isTokenReplaced,
                    true,
                  );
                }}
                disabled={disabled}
              />
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="basic-password">{t("voice.tools.password", "Password")}</Label>
                <Input
                  id="basic-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setIsPasswordReplaced(true);
                    emitChange(
                      authType,
                      tokenValue,
                      username,
                      e.target.value,
                      headerName,
                      isTokenReplaced,
                      true,
                    );
                  }}
                  disabled={disabled}
                  className="font-mono text-xs"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
