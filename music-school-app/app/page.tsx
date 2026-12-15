import HomeView from "./HomeView";
import { getInstructors } from "@/lib/instructors-server";

export default async function HomePage() {
  return <HomeView instructors={await getInstructors()} />;
}
