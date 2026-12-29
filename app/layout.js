export const metadata = {
  title: "Malachite — recette privée",
  robots: { index: false, follow: false, noarchive: true }
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>{children}</body>
    </html>
  );
}
