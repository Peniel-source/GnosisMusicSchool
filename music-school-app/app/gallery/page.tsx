import type { Metadata } from "next";
import Room from "@/components/room/Room";

export const metadata: Metadata = {
  title: "Gallery | Gnosis Fundamental Music Academy",
  description: "Walk through pictures of our students singing, playing and dancing at the Children in Worship and Carols Service.",
};

export default function Page() {
  return <Room start="gallery" />;
}
