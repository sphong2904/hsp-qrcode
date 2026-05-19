"use client";

import {
  ChevronDownIcon,
  ChevronUpIcon,
  ImageIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  DARK_QR_PRESET,
  DEFAULT_QR_OPTIONS,
  LIGHT_QR_PRESET,
  normalizeHexColor,
  normalizeStyleOptions,
  readLogoFile,
  type QrDotStyle,
  type QrErrorCorrectionLevel,
  type QrStyleOptions,
} from "@/lib/qr";

interface QrOptionsProps {
  options: QrStyleOptions;
  onChange: (options: QrStyleOptions) => void;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}

const ECC_OPTIONS: {
  value: QrErrorCorrectionLevel;
  label: string;
  description: string;
}[] = [
  { value: "L", label: "낮음 (L)", description: "용량 우선" },
  { value: "M", label: "보통 (M)", description: "일반 용도" },
  { value: "Q", label: "높음 (Q)", description: "인쇄·스캔 안정" },
  { value: "H", label: "최고 (H)", description: "로고 삽입 권장" },
];

const DOT_STYLE_OPTIONS: { value: QrDotStyle; label: string }[] = [
  { value: "square", label: "사각형" },
  { value: "dots", label: "점" },
  { value: "rounded", label: "둥근 모서리" },
];

export function QrOptions({
  options,
  onChange,
  expanded,
  onExpandedChange,
}: QrOptionsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { resolvedTheme } = useTheme();
  const hasLogo = Boolean(options.logoDataUrl);

  const patch = (partial: Partial<QrStyleOptions>) => {
    onChange({ ...options, ...partial });
  };

  const handleReset = () => {
    onChange(normalizeStyleOptions(DEFAULT_QR_OPTIONS));
    toast.success("설정을 초기화했습니다.");
  };

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return;

    try {
      const dataUrl = await readLogoFile(file);
      onChange({
        ...options,
        logoDataUrl: dataUrl,
        errorCorrectionLevel:
          options.errorCorrectionLevel === "L" ||
          options.errorCorrectionLevel === "M"
            ? "H"
            : options.errorCorrectionLevel,
      });
      toast.success("로고가 적용되었습니다. 오류 수정 레벨 H를 권장합니다.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "로고 업로드에 실패했습니다."
      );
    }
  };

  const applyPreset = (preset: typeof LIGHT_QR_PRESET | typeof DARK_QR_PRESET) => {
    patch({
      foreground: preset.foreground,
      background: preset.background,
    });
    toast.success("색상 프리셋을 적용했습니다.");
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          className="flex-1 justify-between px-0 hover:bg-transparent"
          onClick={() => onExpandedChange(!expanded)}
          aria-expanded={expanded}
        >
          <span className="text-sm font-medium sm:text-[15px]">고급 설정</span>
          {expanded ? (
            <ChevronUpIcon className="size-4" />
          ) : (
            <ChevronDownIcon className="size-4" />
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleReset}
          aria-label="설정 초기화"
        >
          <RotateCcwIcon className="size-4" />
          초기화
        </Button>
      </div>

      {expanded && (
        <div className="space-y-5 pt-2 sm:space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>크기</Label>
              <span className="text-muted-foreground text-sm">
                {options.size}px
              </span>
            </div>
            <Slider
              min={200}
              max={600}
              step={10}
              value={[options.size]}
              onValueChange={(value) => {
                const next = Array.isArray(value) ? value[0] : value;
                patch({ size: typeof next === "number" ? next : 300 });
              }}
              aria-label="QR 코드 크기"
            />
          </div>

          <div className="space-y-2">
            <Label>색상 프리셋</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => applyPreset(LIGHT_QR_PRESET)}
              >
                밝은 QR
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => applyPreset(DARK_QR_PRESET)}
              >
                어두운 QR
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0 text-xs"
                onClick={() =>
                  applyPreset(
                    resolvedTheme === "dark" ? DARK_QR_PRESET : LIGHT_QR_PRESET
                  )
                }
              >
                UI 테마 맞춤
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ColorField
              key={`fg-${options.foreground}`}
              id="qr-fg"
              label="전경색 (QR 패턴)"
              value={options.foreground}
              onChange={(foreground) => patch({ foreground })}
            />
            <ColorField
              key={`bg-${options.background}-${options.transparentBackground}`}
              id="qr-bg"
              label="배경색"
              value={options.background}
              disabled={options.transparentBackground}
              onChange={(background) => patch({ background })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <Label htmlFor="qr-transparent">투명 배경</Label>
                <p className="text-muted-foreground text-xs">
                  PNG·SVG 저장 시 배경이 투명하게 저장됩니다
                </p>
              </div>
              <Switch
                id="qr-transparent"
                checked={options.transparentBackground}
                onCheckedChange={(checked) =>
                  patch({ transparentBackground: Boolean(checked) })
                }
              />
          </div>

          <div className="space-y-2">
            <Label>도트 스타일</Label>
            <Select
              value={options.dotStyle}
              onValueChange={(value) => patch({ dotStyle: value as QrDotStyle })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="스타일 선택" />
              </SelectTrigger>
              <SelectContent>
                {DOT_STYLE_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>여백 (margin)</Label>
              <span className="text-muted-foreground text-sm">
                {options.margin}px
              </span>
            </div>
            <Slider
              min={0}
              max={48}
              step={2}
              value={[options.margin]}
              onValueChange={(value) => {
                const next = Array.isArray(value) ? value[0] : value;
                patch({ margin: typeof next === "number" ? next : 10 });
              }}
              aria-label="QR 코드 여백"
            />
            <p className="text-muted-foreground text-xs">
              인쇄·스캔 시 QR 주변의 조용한 공간입니다
            </p>
          </div>

          <div className="space-y-2">
            <Label>오류 수정 레벨</Label>
            <Select
              value={options.errorCorrectionLevel}
              onValueChange={(value) =>
                patch({ errorCorrectionLevel: value as QrErrorCorrectionLevel })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="레벨 선택" />
              </SelectTrigger>
              <SelectContent>
                {ECC_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label} — {item.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasLogo && (
              <p className="text-muted-foreground text-xs">
                로고가 있을 때는 H(최고) 레벨이 스캔 성공률에 유리합니다.
              </p>
            )}
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>중앙 로고</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(e) => {
                void handleLogoUpload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageIcon className="size-4" />
                {hasLogo ? "로고 변경" : "로고 업로드"}
              </Button>
              {hasLogo && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => patch({ logoDataUrl: null })}
                  aria-label="로고 제거"
                >
                  <XIcon className="size-4" />
                </Button>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              PNG/JPG, 최대 2MB
            </p>
            {hasLogo && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <Label>로고 크기</Label>
                  <span className="text-muted-foreground text-sm">
                    {Math.round(options.logoSize * 100)}%
                  </span>
                </div>
                <Slider
                  min={15}
                  max={45}
                  step={1}
                  value={[Math.round(options.logoSize * 100)]}
                  onValueChange={(value) => {
                    const next = Array.isArray(value) ? value[0] : value;
                    patch({
                      logoSize:
                        typeof next === "number"
                          ? Math.min(0.45, Math.max(0.15, next / 100))
                          : 0.3,
                    });
                  }}
                  aria-label="로고 크기"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ColorField({
  id,
  label,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);

  const commitColor = (raw: string, fallback: string) => {
    const normalized = normalizeHexColor(raw);
    if (normalized) {
      setDraft(normalized);
      onChange(normalized);
    } else if (raw.trim() === "") {
      setDraft(fallback);
      onChange(fallback);
    } else {
      setDraft(fallback);
      toast.error("올바른 hex 색상(#RRGGBB)을 입력해 주세요.");
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commitColor(draft, value)}
          className="text-sm"
        />
        <Input
          type="color"
          disabled={disabled}
          value={normalizeHexColor(draft) ?? value}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(e.target.value);
          }}
          className="h-9 w-12 shrink-0 cursor-pointer p-1 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={`${label} 색상 선택`}
        />
      </div>
    </div>
  );
}
