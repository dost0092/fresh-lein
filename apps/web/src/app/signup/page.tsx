import { redirect } from "next/navigation";
import { inviteOnly } from "@/lib/access";
import { SignupForm } from "./SignupForm";

// Invite-only: new accounts start with a demo request, so sign-up sends people there, carrying
// what they said they need. FRESHLIEN_INVITE_ONLY=off brings self-serve sign-up back.
export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (inviteOnly()) {
    const q = await searchParams;
    const prompt = typeof q.prompt === "string" ? q.prompt.slice(0, 500) : "";
    redirect(prompt ? `/demo?${new URLSearchParams({ note: prompt })}` : "/demo");
  }
  return <SignupForm />;
}
