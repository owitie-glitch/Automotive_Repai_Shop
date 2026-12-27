import "./globals.css";
import "@fontsource-variable/manrope";
import { Shell } from "@/components/shell";
export const metadata = {
  title: {
    default: "Apex Autoworks | Automotive Repair & Service",
    template: "%s | Apex Autoworks",
  },
  description:
    "Explore engine repair, maintenance and diagnostics, request a quotation or book a workshop appointment.",
  robots: { index: !!process.env.NEXT_PUBLIC_SUPABASE_URL, follow: true },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
