import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPendingUserCount } from "@/lib/movies";
import { AdminShell } from "@/components/admin/admin-shell";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Studio",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login?next=/admin");
  }

  if (session.role !== "admin") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/35 bg-red-500/12 text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
          Admin access required
        </h1>
        <p className="mt-2 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          You are currently signed in as{" "}
          <span className="text-zinc-950 dark:text-zinc-200">{session.email}</span> (viewer role).
          Sign in with an administrator account to manage Google Drive movie
          links.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link href="/" className={buttonVariants({ variant: "secondary" })}>
            Return to User Panel
          </Link>
          <Link
            href="/login?next=/admin"
            className={buttonVariants({ variant: "default" })}
          >
            Switch Account
          </Link>
        </div>
      </main>
    );
  }

  const pendingCount = await getPendingUserCount();

  return (
    <AdminShell session={session} pendingCount={pendingCount}>
      {children}
    </AdminShell>
  );
}
