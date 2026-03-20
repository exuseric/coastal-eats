import { getSession } from "@/lib/auth";
import { StaffDashboard } from "@/features/dashboard/components/StaffDashboard";
import { ManagerDashboard } from "@/features/dashboard/components/ManagerDashboard";
import { AdminDashboard } from "@/features/dashboard/components/AdminDashboard";
import { redirect } from "next/navigation";

export default async function Page({ searchParams }: { searchParams: Promise<{ locationId?: string }> }) {
  const session = await getSession();
  const params = await searchParams;

  if (!session?.user) {
    redirect("/sign-in");
  }

  const { role, id } = session.user;

  if (role === "admin") {
    return <AdminDashboard userId={id} />;
  }

  if (role === "manager") {
    return <ManagerDashboard userId={id} />;
  }

  return <StaffDashboard userId={id} />;
}