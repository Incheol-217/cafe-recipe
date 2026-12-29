import { brandName } from "../lib/brand";
import NavigationProgress from "./navigation-progress";
import ScrollTop from "./scroll-top";
import { LanguageProvider } from "./language";
import type { Metadata } from "next";
import Loading from "./loading-spinner";
import { Suspense, type CSSProperties } from "react";
import { lightOriginTheme } from "@montage-ui/theme";
import "./globals.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";

export const metadata: Metadata = {
  title: {
    default: `${brandName} | 음료와 디저트 레시피 마켓`,
    template: `%s | ${brandName}`,
  },
  description: "음료와 디저트 레시피를 만나는 카페 레시피 마켓",
};

const tokens = { "--radius": lightOriginTheme.radius[12] } as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" style={tokens}>
      <body>
        <LanguageProvider>
          <Suspense fallback={<Loading />}>{children}</Suspense>
          <ScrollTop />
          <NavigationProgress />
        </LanguageProvider>
      </body>
    </html>
  );
}
