export const metadata = { title: "LIFE.OS" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ background: "#050505", color: "#fff" }}>{children}</body>
    </html>
  );
}
