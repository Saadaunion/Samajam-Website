import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

async function TeamAuthGate({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/team");
  }

  const resolved = await resolveUserRole(supabase, user.email);
  if (resolved.kind === "unauthorized") {
    redirect("/login?error=unauthorized_account");
  }

  return <>{children}</>;
}

export default function TeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <TeamAuthGate>{children}</TeamAuthGate>
    </Suspense>
  );
}
