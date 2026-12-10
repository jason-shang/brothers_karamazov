import type { Metadata } from "next";
import TownExperience from "@/components/town/TownExperience";

export const metadata: Metadata = {
  title: "Walk Skotoprigonyevsk",
  description: "Walk the snowy town of The Brothers Karamazov in first person and talk with its people.",
};

export default function TownPage() {
  return <TownExperience />;
}
