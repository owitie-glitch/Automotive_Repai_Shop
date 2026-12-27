import { Services, Vehicle } from "@/components/services";
import { Schedule } from "@/components/schedule";

export const metadata = {
  title: "Our Services",
  description:
    "Browse automotive services, explore the systems in your vehicle and request a quotation.",
};

export default function ServicesPage() {
  return (
    <>
      <Services standalone />
      <Vehicle />
      <Schedule />
    </>
  );
}
