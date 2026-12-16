import { redirect } from "next/navigation";

// The old "More" page is now the Settings hub.
export default function MorePage() {
  redirect("/app/settings");
}
