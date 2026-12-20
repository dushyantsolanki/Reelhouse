import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { UserNavbar } from "@/components/user/navbar";
import { Footer } from "@/components/user/footer";

export const dynamic = "force-dynamic";

export default async function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <UserNavbar session={session} />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
