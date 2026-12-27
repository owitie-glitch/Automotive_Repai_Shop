import { Contact } from "@/components/contact";
import { Schedule } from "@/components/schedule";

export const metadata = {
  title: "Contact Us",
  description:
    "Contact the workshop about a repair, an appointment or a quotation.",
};

export default function ContactPage() {
  return (
    <>
      <Contact standalone />
      <Schedule />
    </>
  );
}
