"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Ban,
  Clock,
  Loader2,
  ShieldCheck,
  User,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

type ErrorKind = "error" | "pending" | "rejected";

export function AuthForm({
  mode,
  redirectTo,
}: {
  mode: "login" | "register";
  redirectTo?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [errorKind, setErrorKind] = React.useState<ErrorKind>("error");
  const [pendingSubmittedEmail, setPendingSubmittedEmail] = React.useState<
    string | null
  >(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrorKind("error");
    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "ACCOUNT_PENDING") {
          setErrorKind("pending");
        } else if (data.code === "ACCOUNT_REJECTED") {
          setErrorKind("rejected");
        } else {
          setErrorKind("error");
        }
        setError(data.error || "Authentication failed.");
        return;
      }

      // Newly registered accounts require admin approval before login
      if (mode === "register" && data.pending) {
        setPendingSubmittedEmail(data.user.email);
        toast({
          title: "Approval request sent",
          description: "An administrator must approve your account before login.",
          variant: "default",
        });
        return;
      }

      toast({
        title: `Welcome back, ${data.user.name}`,
        variant: "success",
      });

      const target =
        redirectTo || (data.user.role === "admin" ? "/admin" : "/");
      router.push(target);
      router.refresh();
    } catch {
      setErrorKind("error");
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: "admin" | "viewer") => {
    if (role === "admin") {
      setEmail("admin@reelhouse.local");
      setPassword("Admin@1234");
    } else {
      setEmail("viewer@reelhouse.local");
      setPassword("Viewer@1234");
    }
    setError(null);
    setErrorKind("error");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.10),transparent_55%)]"
      />

      <div className="fixed right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6 animate-reveal">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        {pendingSubmittedEmail ? (
          <Card className="border-amber-500/30 bg-white/95 backdrop-blur-xl dark:bg-zinc-950/95">
            <CardHeader className="items-center text-center space-y-3 pt-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/35 bg-amber-500/12 text-amber-600 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400">
                <Clock className="h-7 w-7" />
              </div>
              <CardTitle className="text-2xl font-bold tracking-tight">
                Awaiting Admin Approval
              </CardTitle>
              <CardDescription className="max-w-sm leading-relaxed">
                Your access request for{" "}
                <strong className="font-medium text-zinc-950 dark:text-zinc-100">
                  {pendingSubmittedEmail}
                </strong>{" "}
                has been submitted. You&apos;ll be able to sign in and watch
                movies as soon as an administrator approves your request.
              </CardDescription>
            </CardHeader>
            <CardFooter className="flex flex-col gap-2 pb-8">
              <Link
                href="/login"
                className={buttonVariants({
                  variant: "default",
                  className: "w-full",
                })}
              >
                Back to Sign In
              </Link>
            </CardFooter>
          </Card>
        ) : (
          <Card className="border-zinc-200 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/95">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-bold tracking-tight">
                {mode === "login"
                  ? "Sign in to Reelhouse"
                  : "Request member access"}
              </CardTitle>
              <CardDescription>
                {mode === "login"
                  ? "Approved members only. Sign in to stream movies or open Admin Studio."
                  : "New accounts require administrator approval before you can sign in."}
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                {error && (
                  <div
                    className={
                      errorKind === "pending"
                        ? "flex items-start gap-2.5 rounded-md border border-amber-500/35 bg-amber-500/12 px-3 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
                        : errorKind === "rejected"
                        ? "flex items-start gap-2.5 rounded-md border border-red-500/40 bg-red-500/12 px-3 py-2.5 text-xs text-red-700 dark:text-red-200"
                        : "flex items-start gap-2.5 rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-200"
                    }
                  >
                    {errorKind === "pending" ? (
                      <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : errorKind === "rejected" ? (
                      <Ban className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span className="leading-relaxed">{error}</span>
                  </div>
                )}

                {mode === "register" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Maya Lin"
                      autoComplete="name"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    minLength={mode === "register" ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register" ? "At least 8 characters" : "••••••••"
                    }
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                  />
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === "login" ? "Sign in" : "Submit Access Request"}
                </Button>

                {mode === "login" && (
                  <div className="space-y-2 pt-2">
                    <p className="text-center font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Quick demo credentials
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => fillDemo("admin")}
                        className="flex items-center justify-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-500/20 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 cursor-pointer"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Admin Demo
                      </button>
                      <button
                        type="button"
                        onClick={() => fillDemo("viewer")}
                        className="flex items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200/80 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <User className="h-3.5 w-3.5" />
                        Viewer Demo
                      </button>
                    </div>
                  </div>
                )}
              </CardContent>

              <CardFooter className="justify-center border-t border-zinc-200 pt-4 text-xs text-zinc-500 dark:border-white/[0.06] dark:text-zinc-400">
                {mode === "login" ? (
                  <>
                    New to Reelhouse?{" "}
                    <Link
                      href="/register"
                      className="ml-1 font-medium text-amber-600 hover:underline dark:text-amber-300"
                    >
                      Request access
                    </Link>
                  </>
                ) : (
                  <>
                    Already approved?{" "}
                    <Link
                      href="/login"
                      className="ml-1 font-medium text-amber-600 hover:underline dark:text-amber-300"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </CardFooter>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
