import { QrGenerator } from "@/components/qr/qr-generator";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <div className="bg-background flex min-h-screen flex-col">
      <header className="border-b">
        <div className="app-container flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:py-5 lg:py-6">
          <div className="space-y-1.5 sm:space-y-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              QR Code 제작
            </h1>
            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed sm:text-[15px] lg:text-base">
              URL이나 텍스트를 입력하고 색상·크기·로고를 조절한 뒤, PNG나 SVG로
              저장하세요.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="app-container flex-1 py-5 sm:py-8 lg:py-10">
        <QrGenerator />
      </main>

    </div>
  );
}
