import { About } from "@/components/about";
import { Reviews } from "@/components/work";
import { Schedule } from "@/components/schedule";

export const metadata = {
  title: "About Us",
  description:
    "Step inside the workshop and learn how we diagnose faults, explain repairs and select parts.",
};

export default function AboutPage() {
  return (
    <>
      <About standalone />
      <Reviews />
      <Schedule />
    </>
  );
}
