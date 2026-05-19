"use client";

import type QRCodeStyling from "qr-code-styling";
import {
  CopyIcon,
  DownloadIcon,
  LinkIcon,
  Loader2Icon,
  QrCodeIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildQrConfig,
  downloadQrAtScale,
  loadQrCodeStyling,
  type QrExportScale,
  type QrInputType,
  type QrStyleOptions,
} from "@/lib/qr";

interface QrPreviewProps {
  payload: string;
  options: QrStyleOptions;
  inputType: QrInputType;
  onOptionsChange: (options: QrStyleOptions) => void;
  urlWarning?: string;
  lengthWarning?: boolean;
}

const EXPORT_SCALE_OPTIONS: { value: QrExportScale; label: string }[] = [
  { value: 1, label: "1x (미리보기와 동일)" },
  { value: 2, label: "2x (고해상도)" },
  { value: 4, label: "4x (인쇄용)" },
];

export function QrPreview({
  payload,
  options,
  inputType,
  onOptionsChange,
  urlWarning,
  lengthWarning,
}: QrPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<QRCodeStyling | null>(null);
  const [renderState, setRenderState] = useState<"idle" | "loading" | "ready">(
    "idle"
  );
  const [downloading, setDownloading] = useState(false);

  const hasPayload = payload.trim().length > 0;
  const ready = hasPayload && renderState === "ready";
  const loading = hasPayload && renderState === "loading";

  const exportPixelSize = options.size * options.exportScale;

  useEffect(() => {
    if (!hasPayload) {
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      qrRef.current = null;
      return;
    }

    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async QR render lifecycle
    setRenderState("loading");

    const render = async () => {
      const QRCodeStyling = await loadQrCodeStyling();
      if (cancelled || !containerRef.current) return;

      const config = buildQrConfig(payload, options, 1);

      if (qrRef.current) {
        qrRef.current.update(config);
      } else {
        containerRef.current.innerHTML = "";
        qrRef.current = new QRCodeStyling(config);
        qrRef.current.append(containerRef.current);
      }

      if (!cancelled) {
        setRenderState("ready");
      }
    };

    void render();

    return () => {
      cancelled = true;
    };
  }, [hasPayload, payload, options]);

  const handleDownload = async (extension: "png" | "svg") => {
    if (!hasPayload) {
      toast.error("먼저 QR 코드를 생성해 주세요.");
      return;
    }

    setDownloading(true);
    try {
      await downloadQrAtScale(payload, options, extension);
      const scaleLabel =
        options.exportScale > 1 ? ` (${options.exportScale}x)` : "";
      toast.success(
        `${extension.toUpperCase()}${scaleLabel} 파일을 저장했습니다.`
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "다운로드에 실패했습니다."
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyImage = async () => {
    if (!qrRef.current) {
      toast.error("먼저 QR 코드를 생성해 주세요.");
      return;
    }

    try {
      const blob = await qrRef.current.getRawData("png");
      if (!blob || !(blob instanceof Blob)) {
        throw new Error("이미지 데이터를 가져올 수 없습니다.");
      }

      if (!navigator.clipboard?.write) {
        throw new Error("이 브라우저는 클립보드 복사를 지원하지 않습니다.");
      }

      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      toast.success("이미지를 클립보드에 복사했습니다.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "클립보드 복사에 실패했습니다."
      );
      void handleDownload("png");
      toast.info("대신 PNG 파일을 저장했습니다.");
    }
  };

  const handleCopyText = async () => {
    if (!payload.trim()) return;

    try {
      await navigator.clipboard.writeText(payload);
      toast.success(
        inputType === "url" ? "URL을 복사했습니다." : "텍스트를 복사했습니다."
      );
    } catch {
      toast.error("클립보드 복사에 실패했습니다.");
    }
  };

  return (
    <Card className="py-4 sm:py-5 lg:sticky lg:top-5 lg:self-start xl:top-6">
      <CardHeader className="gap-1.5 px-4 sm:px-6">
        <CardTitle className="app-card-title">미리보기</CardTitle>
        <CardDescription className="app-card-desc">
          스마트폰 카메라로 스캔해 보세요. 인쇄 시에는 여백을 충분히 두면
          좋습니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3.5 px-4 sm:space-y-4 sm:px-6">
        {(urlWarning || lengthWarning) && (
          <div className="flex flex-wrap gap-2" role="status" aria-live="polite">
            {urlWarning && (
              <Badge variant="destructive" className="font-normal">
                {urlWarning}
              </Badge>
            )}
            {lengthWarning && (
              <Badge variant="secondary" className="font-normal">
                내용이 길면 스캔이 어려울 수 있습니다
              </Badge>
            )}
          </div>
        )}

        <div
          className={`relative flex min-h-[220px] items-center justify-center rounded-lg border border-dashed p-4 sm:min-h-[260px] sm:p-6 lg:min-h-[300px] ${
            options.transparentBackground
              ? "bg-[repeating-conic-gradient(#e2e8f0_0%_25%,#fff_0%_50%)] bg-size-[16px_16px] dark:bg-[repeating-conic-gradient(#334155_0%_25%,#1e293b_0%_50%)]"
              : "bg-card"
          }`}
        >
          {hasPayload ? (
            <>
              <div
                ref={containerRef}
                className={`flex items-center justify-center transition-opacity [&_canvas]:max-w-full ${loading ? "opacity-0" : "opacity-100"}`}
              />
              {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg bg-background/80">
                  <Loader2Icon className="text-muted-foreground size-8 animate-spin" />
                  <p className="text-muted-foreground text-sm">QR 생성 중…</p>
                </div>
              )}
            </>
          ) : (
            <div className="text-muted-foreground flex flex-col items-center gap-3 text-center">
              <QrCodeIcon className="size-12 opacity-40" />
              <p className="text-xs sm:text-sm">내용을 입력하면 QR이 나타납니다</p>
            </div>
          )}
        </div>

        {hasPayload && (
          <div className="space-y-1.5">
            <p className="text-muted-foreground text-xs font-medium">
              QR에 담기는 내용
            </p>
            <p className="bg-muted/50 break-all rounded-md border px-2.5 py-2 text-[11px] leading-relaxed sm:px-3 sm:text-xs">
              {payload}
            </p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col gap-2.5 px-4 sm:gap-3 sm:px-6">
        <div className="w-full space-y-1.5 sm:space-y-2">
          <Label className="text-sm">다운로드 해상도</Label>
          <Select
            value={String(options.exportScale)}
            onValueChange={(value) =>
              onOptionsChange({
                ...options,
                exportScale: Number(value) as QrExportScale,
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EXPORT_SCALE_OPTIONS.map((item) => (
                <SelectItem key={item.value} value={String(item.value)}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-muted-foreground text-xs">
            저장 크기: {exportPixelSize}×{exportPixelSize}px (미리보기{" "}
            {options.size}px)
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row">
          <Button
            className="h-9 flex-1 text-sm sm:h-10"
            disabled={!ready || downloading}
            onClick={() => void handleDownload("png")}
          >
            <DownloadIcon className="size-4" />
            PNG 저장
          </Button>
          <Button
            variant="secondary"
            className="h-9 flex-1 text-sm sm:h-10"
            disabled={!ready || downloading}
            onClick={() => void handleDownload("svg")}
          >
            <DownloadIcon className="size-4" />
            SVG 저장
          </Button>
          <Button
            variant="outline"
            className="h-9 flex-1 text-sm sm:h-10"
            disabled={!ready || downloading}
            onClick={() => void handleCopyImage()}
          >
            <CopyIcon className="size-4" />
            이미지 복사
          </Button>
        </div>
        <Button
          variant="ghost"
          className="h-9 w-full text-sm sm:h-10"
          disabled={!hasPayload}
          onClick={() => void handleCopyText()}
        >
          <LinkIcon className="size-4" />
          {inputType === "url" ? "URL 복사" : "텍스트 복사"}
        </Button>
      </CardFooter>
    </Card>
  );
}
