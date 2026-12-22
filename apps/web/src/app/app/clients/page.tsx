import { redirect } from "next/navigation";

/** Moved into the admin dashboard. */
export default function Clients() {
  redirect("/app/admin?view=clients");
}
