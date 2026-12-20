"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Check,
  Clock,
  Loader2,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { TablePagination } from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { AdminUserRow } from "@/lib/types";

type StatusTab = "all" | "pending" | "approved" | "rejected";

export function UsersManager({
  initialUsers,
  currentAdminId,
}: {
  initialUsers: AdminUserRow[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [users, setUsers] = React.useState(initialUsers);
  const [tab, setTab] = React.useState<StatusTab>(
    initialUsers.some((u) => u.status === "pending") ? "pending" : "all"
  );
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = React.useState<AdminUserRow | null>(
    null
  );
  const [rejectReason, setRejectReason] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (tab !== "all" && u.status !== tab) return false;
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, tab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedUsers = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const updateUserStatus = async (
    user: AdminUserRow,
    status: "approved" | "rejected",
    rejectionReason = ""
  ) => {
    setBusyId(user.id);
    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(user.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, rejectionReason }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not update user status.");
      }
      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id && data.user ? data.user : item
        )
      );
      toast({
        title:
          status === "approved"
            ? `${user.name} approved`
            : `${user.name} rejected`,
        description:
          status === "approved"
            ? "User can now sign in and stream movies."
            : "User cannot log in or access the movie portal.",
        variant: status === "approved" ? "success" : "default",
      });
      setRejectTarget(null);
      setRejectReason("");
      router.refresh();
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = users.filter((u) => u.status === "pending").length;
  const approvedCount = users.filter((u) => u.status === "approved").length;
  const rejectedCount = users.filter((u) => u.status === "rejected").length;

  const tabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "pending", label: "Pending Requests", count: pendingCount },
    { id: "approved", label: "Approved", count: approvedCount },
    { id: "rejected", label: "Rejected", count: rejectedCount },
    { id: "all", label: "All Users", count: users.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
          Users &amp; Login Approvals
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Review new member requests. Only approved accounts can sign in and
          watch movies — rejected users are blocked immediately.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-zinc-200 p-4 dark:border-white/[0.07] lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  tab === item.id
                    ? "border border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                    : "border border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-200"
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none",
                    item.id === "pending" && item.count > 0
                      ? "bg-amber-500 text-zinc-100 dark:bg-amber-500 dark:text-zinc-950 font-semibold"
                      : "opacity-75"
                  )}
                >
                  {item.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or email..."
              className="pl-9"
            />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Access Status</TableHead>
              <TableHead>Activity</TableHead>
              <TableHead>Requested</TableHead>
              <TableHead className="text-right">Approval Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedUsers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-14 text-center text-sm text-zinc-500 dark:text-zinc-400"
                >
                  {tab === "pending"
                    ? "No pending login requests right now."
                    : "No users match this filter."}
                </TableCell>
              </TableRow>
            ) : (
              paginatedUsers.map((user) => {
                const isSelf = user.id === currentAdminId;
                const isBusy = busyId === user.id;
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-zinc-950 dark:text-white">
                          {user.name}
                          {isSelf && (
                            <span className="ml-2 font-mono text-[10px] uppercase text-amber-600 dark:text-amber-300">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          {user.email}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      {user.role === "admin" ? (
                        <Badge variant="default">
                          <ShieldCheck className="h-3 w-3" />
                          Admin
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Viewer</Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1">
                        {user.status === "pending" && (
                          <Badge variant="default">
                            <Clock className="h-3 w-3" />
                            Pending
                          </Badge>
                        )}
                        {user.status === "approved" && (
                          <Badge variant="success">
                            <Check className="h-3 w-3" />
                            Approved
                          </Badge>
                        )}
                        {user.status === "rejected" && (
                          <Badge variant="destructive">
                            <Ban className="h-3 w-3" />
                            Rejected
                          </Badge>
                        )}
                        {user.status === "rejected" && user.rejectionReason && (
                          <p className="max-w-[200px] truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                            {user.rejectionReason}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-xs text-zinc-600 dark:text-zinc-400">
                      <span className="font-mono">{user.watchlistCount}</span>{" "}
                      saved ·{" "}
                      <span className="font-mono">{user.watchedCount}</span>{" "}
                      playing
                    </TableCell>

                    <TableCell className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      {user.createdAt.slice(0, 10)}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center justify-end gap-1.5">
                        {isSelf ? (
                          <span className="text-xs text-zinc-400">—</span>
                        ) : (
                          <>
                            {user.status !== "approved" && (
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  updateUserStatus(user, "approved")
                                }
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Approve
                              </Button>
                            )}
                            {user.status !== "rejected" && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                className="hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
                                onClick={() => {
                                  setRejectTarget(user);
                                  setRejectReason("");
                                }}
                              >
                                <X className="h-3.5 w-3.5" />
                                {user.status === "approved"
                                  ? "Revoke"
                                  : "Reject"}
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <TablePagination
          totalItems={filtered.length}
          page={currentPage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          itemLabel="users"
        />
      </Card>

      {/* Reject / Revoke Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent
          className="max-w-md"
          onClose={() => {
            setRejectTarget(null);
            setRejectReason("");
          }}
        >
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/12 text-red-600 dark:text-red-400">
                <Ban className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <DialogTitle>
                  {rejectTarget?.status === "approved"
                    ? "Revoke user access?"
                    : "Reject login request?"}
                </DialogTitle>
                <DialogDescription>
                  Immediate portal lockout.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody className="space-y-4">
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              <strong className="font-semibold text-zinc-950 dark:text-white">
                {rejectTarget?.name}
              </strong>{" "}
              (<span className="font-mono text-xs">{rejectTarget?.email}</span>)
              will be blocked from signing in and immediately signed out of the
              user portal.
            </p>

            <div className="space-y-1.5">
              <Label htmlFor="rejectReason">Reason (optional)</Label>
              <Textarea
                id="rejectReason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Account not recognized on the invite list."
                className="min-h-[84px]"
              />
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busyId === rejectTarget?.id}
              onClick={() =>
                rejectTarget &&
                updateUserStatus(rejectTarget, "rejected", rejectReason)
              }
            >
              {busyId === rejectTarget?.id
                ? "Blocking..."
                : rejectTarget?.status === "approved"
                ? "Revoke Access"
                : "Reject Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
