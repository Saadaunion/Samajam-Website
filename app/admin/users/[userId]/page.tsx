import { Suspense } from "react";
import type { Metadata } from "next";
import { UserDetailSettingsClient } from "@/components/admin/users/UserDetailSettingsClient";
import { INITIAL_MANAGED_USERS } from "@/lib/users-leaders-data";

export const metadata: Metadata = {
  title: "User & Leader Settings — Kuttikal Samajam Admin",
  description:
    "Manage profile settings, portal permissions, and logged devices for Main Admins and Team Leaders.",
};

export function generateStaticParams() {
  return INITIAL_MANAGED_USERS.map((u) => ({
    userId: u.id,
  }));
}

function UserDetailShellFallback() {
  return (
    <div className="min-h-screen w-full bg-[#F2F3F6] py-2 lg:h-screen lg:overflow-hidden">
      <div className="flex min-h-screen w-full lg:h-full">
        <div className="hidden h-full w-[264px] shrink-0 lg:block" />
        <div className="samajam-admin-bg min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-6 lg:rounded-l-[28px] lg:px-8" />
      </div>
    </div>
  );
}

async function UserDetailContent({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  return <UserDetailSettingsClient key={userId} userId={userId} />;
}

export default function UserDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  return (
    <Suspense fallback={<UserDetailShellFallback />}>
      <UserDetailContent params={params} />
    </Suspense>
  );
}
