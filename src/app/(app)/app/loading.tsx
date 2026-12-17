import { HomeSkeleton } from "@/components/app/skeleton";

// Shown the instant a tab is tapped, while the server prepares the page.
export default function Loading() {
  return <HomeSkeleton />;
}
