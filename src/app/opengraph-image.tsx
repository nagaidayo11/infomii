import { landingLanguage } from "@/lib/lp/language";
import { ogFonts } from "@/lib/og-font";
import { siteText } from "@/lib/site/text";
import { ImageResponse } from "next/og";

export const alt = "Infomii | Digital guest guides for hotels";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const lang = await landingLanguage();
  const tr = siteText(lang);
  const { family, fonts } = await ogFonts(lang);
  const headline = lang === "ja"
    ? ["ホテル案内ページを", "最短3分で公開"]
    : [tr("ホテル案内ページを最短3分で公開")];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: "56px",
          background:
            "linear-gradient(135deg, #022c22 0%, #065f46 35%, #10b981 100%)",
          color: "white",
          fontFamily: `${family}, sans-serif`,
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "920px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
            textAlign: "center",
            alignItems: "center",
          }}
        >
          <div style={{ fontSize: 34, letterSpacing: 0.6, opacity: 0.95, fontWeight: 700, display: "flex" }}>
            <span>Infom</span>
            <span style={{ color: "#6ee7b7" }}>ii</span>
          </div>
          <div
            style={{
              fontSize: lang === "ja" ? 60 : 52,
              fontWeight: 700,
              lineHeight: 1.16,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            {headline.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
          <div style={{ fontSize: 28, opacity: 0.95 }}>
            {tr("1画面編集で即時更新 / QR運用対応")}
          </div>
          <div style={{ fontSize: 22, opacity: 0.9 }}>Free ¥0 / Pro ¥1,280〜</div>
        </div>
      </div>
    ),
    {
      ...size,
      ...(fonts ? { fonts } : {}),
    },
  );
}
