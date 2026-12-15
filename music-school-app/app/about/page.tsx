import AboutView from "./AboutView";
import { getInstructors } from "@/lib/instructors-server";

export default async function AboutPage() {
  return <AboutView instructors={await getInstructors()} />;
}
