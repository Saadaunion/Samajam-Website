import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminUser } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!(await isAdminUser(supabase, user.email))) {
    redirect("/login?error=unauthorized_admin");
  }

  return <>{children}</>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
