import { Portfolio } from "@/components/work";
import { Schedule } from "@/components/schedule";

export const metadata = {
  title: "Our Work",
  description:
    "Explore workshop projects with interactive before and after photographs and a workshop gallery.",
};

export default function WorkPage() {
  return (
    <>
      <Portfolio standalone />
      <Schedule />
    </>
  );
}
