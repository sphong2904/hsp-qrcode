"use client";

import { ClipboardPasteIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { LONG_TEXT_THRESHOLD, type QrInputType } from "@/lib/qr";

interface QrInputTabsProps {
  inputType: QrInputType;
  onInputTypeChange: (type: QrInputType) => void;
  urlValue: string;
  textValue: string;
  onUrlChange: (value: string) => void;
  onTextChange: (value: string) => void;
}

export function QrInputTabs({
  inputType,
  onInputTypeChange,
  urlValue,
  textValue,
  onUrlChange,
  onTextChange,
}: QrInputTabsProps) {
  const activeValue = inputType === "url" ? urlValue : textValue;
  const charCount = activeValue.length;
  const showLengthWarning = charCount >= LONG_TEXT_THRESHOLD;

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.error("클립보드에 붙여넣을 내용이 없습니다.");
        return;
      }
      onUrlChange(text.trim());
      toast.success("클립보드에서 붙여넣었습니다.");
    } catch {
      toast.error("클립보드 읽기에 실패했습니다. 직접 입력해 주세요.");
    }
  };

  return (
    <Tabs
      value={inputType}
      onValueChange={(value) => onInputTypeChange(value as QrInputType)}
      className="w-full"
    >
      <TabsList className="h-9 w-full sm:h-10">
        <TabsTrigger value="url" className="flex-1 text-sm">
          URL
        </TabsTrigger>
        <TabsTrigger value="text" className="flex-1 text-sm">
          텍스트
        </TabsTrigger>
      </TabsList>

      <TabsContent value="url" className="mt-3 space-y-2 sm:mt-4">
        <Label htmlFor="qr-url" className="text-sm">
          웹사이트 주소
        </Label>
        <div className="flex gap-2">
          <Input
            id="qr-url"
            type="url"
            placeholder="example.com 또는 https://example.com"
            value={urlValue}
            onChange={(e) => onUrlChange(e.target.value)}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => void handlePasteFromClipboard()}
            aria-label="클립보드에서 URL 붙여넣기"
            title="클립보드에서 붙여넣기"
          >
            <ClipboardPasteIcon className="size-4" />
          </Button>
        </div>
        <p className="text-muted-foreground text-xs">
          https:// 없이 입력해도 자동으로 붙습니다.
        </p>
      </TabsContent>

      <TabsContent value="text" className="mt-3 space-y-2 sm:mt-4">
        <Label htmlFor="qr-text" className="text-sm">
          텍스트 내용
        </Label>
        <Textarea
          id="qr-text"
          placeholder="QR Code에 담을 문장을 입력하세요"
          value={textValue}
          onChange={(e) => onTextChange(e.target.value)}
          rows={3}
          className="min-h-[88px] sm:min-h-[100px]"
        />
        <p className="text-muted-foreground text-xs">
          메모, 연락처, 안내 문구 등 자유롭게 입력할 수 있습니다.
        </p>
      </TabsContent>

      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <p
          className={
            showLengthWarning
              ? "text-destructive"
              : "text-muted-foreground"
          }
        >
          {showLengthWarning
            ? `${LONG_TEXT_THRESHOLD.toLocaleString("ko-KR")}자 이상 — 스캔이 어려울 수 있습니다`
            : null}
        </p>
        <p className="text-muted-foreground shrink-0">
          {charCount.toLocaleString("ko-KR")}자
        </p>
      </div>
    </Tabs>
  );
}
