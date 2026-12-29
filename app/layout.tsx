import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/700.css";
import "./style.css";
export const metadata = {
  title: "InterContinental Dhaka | Independent 3D tour",
  description:
    "Explore an architectural interpretation of 1 Minto Road and try a demonstration reservation.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
