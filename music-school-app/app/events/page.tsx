import type { Metadata } from "next";
import EventsView from "./EventsView";

export const metadata: Metadata = {
  title: "Events | Gnosis Fundamental Music Academy",
  description:
    "Recitals, carol services, workshops and showcases at Gnosis Fundamental Music Academy in Teshie. See what's coming up and RSVP.",
};

export default function EventsPage() {
  return <EventsView />;
}
