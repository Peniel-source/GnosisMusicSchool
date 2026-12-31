import type { Metadata } from "next";
import Room from "@/components/room/Room";

export const metadata: Metadata = {
  title: "Play the studio | Gnosis Fundamental Music Academy",
  description: "Walk into our music studio and play the piano, drums, guitars, saxophone and more, right in your browser.",
};

export default function Page() {
  return <Room start="studio" />;
}
