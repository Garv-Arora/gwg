import type { ReactNode } from "react";

export const metadata = {
  title: "Adaapt Brain",
  description:
    "The structured, always-current, executable knowledge layer for a business.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          margin: 0,
          background: "#0b0d12",
          color: "#e8eaed",
        }}
      >
        {children}
      </body>
    </html>
  );
}
