import { redirect } from "next/navigation";
import { inviteOnly } from "@/lib/access";
import { SignupForm } from "./SignupForm";

// Open to everyone. While FRESHLIEN_INVITE_ONLY=on closes sign-up, people are sent to the demo
// request instead, carrying what they said they need.
export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (inviteOnly()) {
    const q = await searchParams;
    const prompt = typeof q.prompt === "string" ? q.prompt.slice(0, 500) : "";
    redirect(prompt ? `/demo?${new URLSearchParams({ note: prompt })}` : "/demo");
  }
  return <SignupForm />;
}
