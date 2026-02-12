import "./globals.css";

export const metadata = {
  title: "LIFE.OS",
  description: "Private timeline, incidents, backups"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
