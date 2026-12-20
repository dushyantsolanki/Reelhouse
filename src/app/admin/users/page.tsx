import { getSession } from "@/lib/auth";
import { listAdminUsers } from "@/lib/movies";
import { UsersManager } from "@/components/admin/users-manager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Users & Approvals",
};

export default async function AdminUsersPage() {
  const [session, users] = await Promise.all([getSession(), listAdminUsers()]);
  return (
    <UsersManager
      initialUsers={users}
      currentAdminId={session?.sub ?? ""}
    />
  );
}
