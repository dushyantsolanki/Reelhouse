import { CheckCircle2, HardDrive, ShieldCheck, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "Drive & PWA Guide",
};

export default function AdminSettingsPage() {
  const hasApiKey = Boolean(process.env.GOOGLE_DRIVE_API_KEY?.trim());
  const hasMongoUri = Boolean(process.env.MONGODB_URI?.trim());
  const hasAuthSecret = Boolean(process.env.AUTH_SECRET?.trim());

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
          Google Drive &amp; PWA Guide
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Production configuration status and best practices for streaming
          movies reliably from Google Drive.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-zinc-500 dark:text-zinc-400">Drive API Key</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Badge variant={hasApiKey ? "success" : "outline"}>
              {hasApiKey ? "Configured" : "Public Proxy Mode"}
            </Badge>
            <HardDrive className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-zinc-500 dark:text-zinc-400">Database</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Badge variant={hasMongoUri ? "success" : "destructive"}>
              {hasMongoUri ? "MongoDB Atlas" : "URI Missing"}
            </Badge>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-zinc-500 dark:text-zinc-400">Auth Secret</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Badge variant={hasAuthSecret ? "success" : "default"}>
              {hasAuthSecret ? "ENV Set" : "Auto-generated"}
            </Badge>
            <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>How to Add a Google Drive Movie</CardTitle>
          <CardDescription>
            Follow these steps so both the @videojs/react Range proxy and the
            Drive Embed fallback play smoothly.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-zinc-700 dark:text-zinc-300">
          <ol className="list-decimal space-y-2.5 pl-5">
            <li>
              Upload an <code className="font-mono text-amber-600 dark:text-amber-300">.mp4</code>{" "}
              (H.264 + AAC recommended for universal browser playback) to Google
              Drive.
            </li>
            <li>
              Right-click the file → <strong>Share</strong> → set General access
              to <strong>&quot;Anyone with the link&quot; (Viewer)</strong>.
            </li>
            <li>
              Copy the share link (e.g.{" "}
              <code className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                https://drive.google.com/file/d/FILE_ID/view?usp=sharing
              </code>
              ) or just the raw file ID.
            </li>
            <li>
              Open <strong>Movies &amp; Drive → Add Movie</strong>, paste the
              link, and click <strong>Verify Link</strong> to check access and
              auto-fill the Drive thumbnail poster.
            </li>
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Progressive Web App (PWA) Readiness
          </CardTitle>
          <CardDescription>
            Configured for installability on iOS, Android, macOS, and Windows.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
          <ul className="space-y-1.5">
            <li>• Dynamic Web App Manifest served at <code className="font-mono text-xs text-amber-600 dark:text-amber-300">/manifest.webmanifest</code></li>
            <li>• Maskable &amp; standard PNG icons (<code className="font-mono text-xs">192px</code>, <code className="font-mono text-xs">512px</code>, Apple Touch Icon)</li>
            <li>• Service Worker (<code className="font-mono text-xs">/sw.js</code>) caches app shell &amp; posters while bypassing Range video streams</li>
            <li>• Dedicated <code className="font-mono text-xs">/offline</code> fallback route when disconnected</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Production Environment Variables</CardTitle>
          <CardDescription>
            Optional overrides you can set in <code className="font-mono">.env.local</code> or your hosting platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-100 p-4 font-mono text-xs leading-relaxed text-zinc-900 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200">
{`MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/reelhouse
MONGODB_DB=reelhouse
AUTH_SECRET=your-long-random-secret-key
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=your-strong-password
GOOGLE_DRIVE_API_KEY=optional-google-drive-api-v3-key`}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
