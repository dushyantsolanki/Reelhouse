import Link from "next/link";
import {
  ArrowRight,
  Clapperboard,
  Eye,
  HardDrive,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { getAdminStats, listMovies } from "@/lib/movies";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCompactNumber, getSafeImageUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, movies] = await Promise.all([
    getAdminStats(),
    listMovies({ includeDrafts: true, sort: "newest" }),
  ]);

  const recentMovies = movies.slice(0, 6);
  const driveShare =
    stats.totalMovies > 0
      ? Math.round((stats.driveMovies / stats.totalMovies) * 100)
      : 0;

  const kpis = [
    {
      label: "Total Catalog",
      value: String(stats.totalMovies),
      sub: `${stats.publishedMovies} published · ${stats.draftMovies} drafts`,
      icon: Clapperboard,
      accent: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Google Drive Links",
      value: String(stats.driveMovies),
      sub: `${stats.directMovies} direct HTTPS streams`,
      icon: HardDrive,
      accent: "text-sky-600 dark:text-sky-400",
    },
    {
      label: "Total Streams",
      value: formatCompactNumber(stats.totalViews),
      sub: `${stats.featuredMovies} featured in hero`,
      icon: Eye,
      accent: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Registered Users",
      value: String(stats.totalUsers),
      sub:
        stats.pendingUsers > 0
          ? `${stats.pendingUsers} pending approval`
          : `${stats.approvedUsers} approved · ${stats.rejectedUsers} rejected`,
      icon: Users,
      accent:
        stats.pendingUsers > 0
          ? "text-amber-600 dark:text-amber-400"
          : "text-zinc-600 dark:text-zinc-200",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400/90">
            Studio Overview
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
            Command Center
          </h1>
        </div>
        <Link
          href="/admin/movies"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus className="h-4 w-4" />
          Add Google Drive Movie
        </Link>
      </div>

      {/* Pending User Approval Alert */}
      {stats.pendingUsers > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              {stats.pendingUsers} pending login{" "}
              {stats.pendingUsers === 1 ? "request" : "requests"} awaiting
              review
            </p>
            <p className="text-xs text-amber-800/80 dark:text-amber-200/75">
              New accounts cannot sign in or watch movies until approved.
            </p>
          </div>
          <Link
            href="/admin/users"
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            Review Requests
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {kpi.label}
                </CardTitle>
                <Icon className={`h-4 w-4 ${kpi.accent}`} />
              </CardHeader>
              <CardContent>
                <div className="font-mono text-3xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                  {kpi.value}
                </div>
                <p className="mt-1 text-xs text-zinc-500">{kpi.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Source Breakdown */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Streaming Source Mix</CardTitle>
            <CardDescription>
              Distribution between Google Drive proxied streams and direct HTTPS
              sources.
            </CardDescription>
          </div>
          <Badge variant="default">
            <Sparkles className="h-3 w-3" />
            Range Proxy Active
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-amber-400 transition-all duration-500"
              style={{ width: `${driveShare}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              Google Drive ({stats.driveMovies} · {driveShare}%)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              Direct HTTPS ({stats.directMovies} · {100 - driveShare}%)
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Recently Added Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Catalog Entries</CardTitle>
            <CardDescription>
              Latest films published to the User Panel.
            </CardDescription>
          </div>
          <Link
            href="/admin/movies"
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 hover:underline dark:text-amber-300"
          >
            Manage all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Movie</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Views</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentMovies.map((movie) => {
              const poster =
                getSafeImageUrl(movie.posterUrl) || "/posters/sintel.jpg";
              return (
                <TableRow key={movie.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-8 overflow-hidden rounded border border-zinc-200 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={poster}
                          alt={movie.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="font-medium text-zinc-950 dark:text-white">{movie.title}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {movie.genre} · {movie.releaseYear}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {movie.sourceType === "gdrive" ? (
                      <Badge variant="drive">Google Drive</Badge>
                    ) : (
                      <Badge variant="muted">Direct HTTPS</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {movie.isPublished ? (
                      <Badge variant="success">Published</Badge>
                    ) : (
                      <Badge variant="outline">Draft</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    {formatCompactNumber(movie.viewsCount)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
