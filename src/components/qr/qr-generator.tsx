"use client";

import { SparklesIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { QrInputTabs } from "@/components/qr/qr-input-tabs";
import { QrOptions } from "@/components/qr/qr-options";
import { QrPreview } from "@/components/qr/qr-preview";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useDebounce } from "@/hooks/use-debounce";
import { useMobileOptionsExpanded } from "@/hooks/use-mobile-options-expanded";
import {
  DEFAULT_QR_OPTIONS,
  EXAMPLE_TEXT,
  EXAMPLE_URL,
  getQrPayload,
  isLongPayload,
  loadPersistedState,
  normalizeStyleOptions,
  savePersistedState,
  validateUrlPayload,
  type QrInputType,
  type QrStyleOptions,
} from "@/lib/qr";

export function QrGenerator() {
  const hydrated = useRef(false);
  const persistLogoWarned = useRef(false);
  const [inputType, setInputType] = useState<QrInputType>("url");
  const [urlValue, setUrlValue] = useState("");
  const [textValue, setTextValue] = useState("");
  const [options, setOptions] = useState<QrStyleOptions>(DEFAULT_QR_OPTIONS);
  const [optionsExpanded, setOptionsExpanded] = useMobileOptionsExpanded();

  useEffect(() => {
    const saved = loadPersistedState();
    if (saved) {
      // localStorage 복원은 클라이언트 마운트 후 1회만 수행
      /* eslint-disable react-hooks/set-state-in-effect -- hydration */
      setInputType(saved.inputType);
      setUrlValue(saved.urlValue);
      setTextValue(saved.textValue);
      setOptions(saved.options);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;

    const result = savePersistedState({
      inputType,
      urlValue,
      textValue,
      options,
    });

    if (
      result === "partial" &&
      options.logoDataUrl &&
      !persistLogoWarned.current
    ) {
      persistLogoWarned.current = true;
      toast.message(
        "로고는 저장 용량 제한으로 새로고침 후 유지되지 않습니다. 나머지 설정은 저장됩니다.",
        { duration: 5000 }
      );
    }
  }, [inputType, urlValue, textValue, options]);

  const rawInput = inputType === "url" ? urlValue : textValue;
  const debouncedInput = useDebounce(rawInput, 300);

  const payload = useMemo(
    () => getQrPayload(inputType, debouncedInput),
    [inputType, debouncedInput]
  );

  const urlValidation = useMemo(() => {
    if (inputType !== "url" || !payload) return { valid: true as const };
    return validateUrlPayload(payload);
  }, [inputType, payload]);

  const lengthWarning = isLongPayload(payload);

  const handleFillExample = () => {
    if (inputType === "url") {
      setUrlValue(EXAMPLE_URL);
      toast.success("예시 URL을 채웠습니다.");
    } else {
      setTextValue(EXAMPLE_TEXT);
      toast.success("예시 텍스트를 채웠습니다.");
    }
  };

  return (
    <div className="grid gap-5 sm:gap-6 lg:grid-cols-2 lg:items-start lg:gap-8">
      <Card className="py-4 sm:py-5">
        <CardHeader className="gap-2.5 px-4 sm:gap-3 sm:px-6">
          <div className="flex items-center justify-between gap-3 sm:gap-4">
            <CardTitle className="app-card-title">내용 입력</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 shrink-0 px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm"
              onClick={handleFillExample}
            >
              <SparklesIcon className="size-3.5 sm:size-4" />
              예시 채우기
            </Button>
          </div>
          <CardDescription className="app-card-desc md:whitespace-nowrap">
            URL 또는 텍스트를 입력하면 실시간으로 QR Code가 만들어집니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 px-4 sm:space-y-6 sm:px-6">
          <QrInputTabs
            inputType={inputType}
            onInputTypeChange={setInputType}
            urlValue={urlValue}
            textValue={textValue}
            onUrlChange={setUrlValue}
            onTextChange={setTextValue}
          />
          <Separator />
          <QrOptions
            options={options}
            onChange={setOptions}
            expanded={optionsExpanded}
            onExpandedChange={setOptionsExpanded}
          />
        </CardContent>
      </Card>

      <QrPreview
        payload={payload}
        options={options}
        inputType={inputType}
        onOptionsChange={(next) => setOptions(normalizeStyleOptions(next))}
        urlWarning={
          !urlValidation.valid ? urlValidation.message : undefined
        }
        lengthWarning={lengthWarning}
      />
    </div>
  );
}
