import { redirect } from "next/navigation";

// Renamed to /dashboard/viewings — kept so old links and bookmarks still work.
export default function SiteVisitsRedirect() {
  redirect("/dashboard/viewings");
}
