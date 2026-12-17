#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const BASE_URL = "https://bingwalls.com";

const REGIONS = [
  { code: "en-US", country: "United States", slug: "united-states" },
  { code: "en-GB", country: "United Kingdom", slug: "united-kingdom" },
  { code: "de-DE", country: "Germany", slug: "germany" },
  { code: "fr-FR", country: "France", slug: "france" },
  { code: "ja-JP", country: "Japan", slug: "japan" },
  { code: "en-IN", country: "India", slug: "india" },
  { code: "en-CA", country: "Canada", slug: "canada" },
  { code: "en-AU", country: "Australia", slug: "australia" },
  { code: "zh-CN", country: "China", slug: "china" },
  { code: "es-ES", country: "Spain", slug: "spain" },
  { code: "it-IT", country: "Italy", slug: "italy" },
  { code: "pt-BR", country: "Brazil", slug: "brazil" },
  { code: "en-NZ", country: "New Zealand", slug: "new-zealand" },
  { code: "en-SG", country: "Singapore", slug: "singapore" },
  { code: "en-WS", country: "Worldwide", slug: "worldwide" },
];

const REGION_CODES = REGIONS.map((r) => r.code);

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "bingwalls-mcp/1.0.0" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
}

function pickImageUrl(wallpaper, size) {
  if (size === "1920") return wallpaper.imageUrl;
  if (size === "mobile") return wallpaper.portraitUrl || wallpaper.download4kUrl;
  return wallpaper.download4kUrl;
}

async function downloadToDisk(wallpaper, regionCode, size, outputDir, customFilename) {
  const imgUrl = pickImageUrl(wallpaper, size);
  const resolvedDir = outputDir
    ? path.resolve(outputDir)
    : path.join(os.homedir(), "Pictures", "BingWalls");
  await fs.mkdir(resolvedDir, { recursive: true });

  const safeName = customFilename
    ? path.basename(customFilename).replace(/[^a-zA-Z0-9._-]/g, "_")
    : `bing-${wallpaper.date}-${regionCode}-${size}.jpg`;
  const targetPath = path.join(resolvedDir, safeName);

  const res = await fetch(imgUrl, {
    headers: { "User-Agent": "bingwalls-mcp/1.0.0" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} downloading ${imgUrl}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(targetPath, buffer);
  return { targetPath, imgUrl, bytes: buffer.length };
}

async function applyDesktopWallpaper(imagePath) {
  const platform = process.platform;

  if (platform === "darwin") {
    const escaped = imagePath.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    await execFileAsync("osascript", [
      "-e",
      `tell application "System Events" to tell every desktop to set picture to "${escaped}"`,
    ]);
    return "macOS Desktop";
  }

  if (platform === "win32") {
    const ps = `
Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public class BW {
  [DllImport("user32.dll", CharSet = CharSet.Auto)]
  public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
"@
[BW]::SystemParametersInfo(0x0014, 0, '${imagePath.replace(/'/g, "''")}', 0x03) | Out-Null
`;
    await execFileAsync("powershell.exe", ["-NoProfile", "-Command", ps]);
    return "Windows Desktop";
  }

  if (platform === "linux") {
    const uri = `file://${imagePath}`;
    const desktop = process.env.XDG_CURRENT_DESKTOP || "";
    try {
      if (desktop.includes("KDE") || desktop.includes("Plasma")) {
        await execFileAsync("plasma-apply-wallpaperimage", [imagePath]);
        return "KDE Plasma";
      }
      await execFileAsync("gsettings", ["set", "org.gnome.desktop.background", "picture-uri", uri]);
      await execFileAsync("gsettings", ["set", "org.gnome.desktop.background", "picture-uri-dark", uri]).catch(() => {});
      return "GNOME";
    } catch {
      try {
        await execFileAsync("feh", ["--bg-fill", imagePath]);
        return "X11 (feh)";
      } catch {
        throw new Error("Downloaded wallpaper, but no supported Linux desktop setter (gsettings, plasma-apply-wallpaperimage, feh) succeeded.");
      }
    }
  }

  throw new Error(`Unsupported platform for setting wallpaper: ${platform}`);
}

const server = new McpServer({
  name: "bingwalls-mcp",
  version: "1.0.0",
});

server.tool(
  "get_today_wallpaper",
  "Get today's 4K Microsoft Bing wallpaper, headline, story, photographer credit, and canonical BingWalls page link.",
  {
    region: z
      .enum(REGION_CODES)
      .optional()
      .default("en-US")
      .describe("Bing market code (default: en-US, e.g. ja-JP, de-DE, en-GB)"),
  },
  async ({ region }) => {
    const data = await fetchJson(`${BASE_URL}/feed/today.json?region=${encodeURIComponent(region)}`);
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: data,
    };
  }
);

server.tool(
  "list_recent_wallpapers",
  "List up to 30 recent daily Bing wallpapers with stories and 4K/1920/mobile image URLs for browsing or theme matching.",
  {
    region: z.enum(REGION_CODES).optional().default("en-US").describe("Bing market code (default: en-US)"),
    limit: z.number().int().min(1).max(30).optional().default(7).describe("Number of days 1-30 (default: 7)"),
  },
  async ({ region, limit }) => {
    const data = await fetchJson(
      `${BASE_URL}/feed/wallpapers.json?region=${encodeURIComponent(region)}&limit=${limit}`
    );
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: data,
    };
  }
);

server.tool(
  "list_regions",
  "List all 15 supported BingWalls regional editions, region codes, JSON feeds, and RSS 2.0 URLs.",
  {},
  async () => {
    const payload = {
      count: REGIONS.length,
      regions: REGIONS.map((r) => ({
        ...r,
        pageUrl: `${BASE_URL}/${r.slug}`,
        todayJsonUrl: `${BASE_URL}/feed/today.json?region=${r.code}`,
        feedJsonUrl: `${BASE_URL}/feed/wallpapers.json?region=${r.code}`,
        rssUrl: `${BASE_URL}/feed/${r.slug}.xml`,
      })),
    };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    };
  }
);

server.tool(
  "download_wallpaper",
  "Download today's 4K, 1920px, or mobile Bing wallpaper image to local disk.",
  {
    region: z.enum(REGION_CODES).optional().default("en-US").describe("Bing market code (default: en-US)"),
    size: z.enum(["4k", "1920", "mobile"]).optional().default("4k").describe("Resolution variant: 4k, 1920, or mobile"),
    outputDir: z.string().optional().describe("Local folder to save image (default: ~/Pictures/BingWalls)"),
    filename: z.string().optional().describe("Optional filename override"),
  },
  async ({ region, size, outputDir, filename }) => {
    const data = await fetchJson(`${BASE_URL}/feed/today.json?region=${encodeURIComponent(region)}`);
    const wp = data.wallpaper;
    if (!wp) throw new Error(`No wallpaper available for region ${region}`);

    const saved = await downloadToDisk(wp, data.region, size, outputDir, filename);
    const result = {
      region: data.region,
      date: wp.date,
      title: wp.title,
      credit: wp.credit,
      pageUrl: wp.pageUrl,
      imageUrl: saved.imgUrl,
      savedPath: saved.targetPath,
      bytes: saved.bytes,
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
    };
  }
);

server.tool(
  "set_desktop_wallpaper",
  "Download today's 4K Microsoft Bing wallpaper and apply it as the desktop background on macOS, Linux, or Windows.",
  {
    region: z.enum(REGION_CODES).optional().default("en-US").describe("Bing market code (default: en-US)"),
    size: z.enum(["4k", "1920"]).optional().default("4k").describe("Desktop resolution: 4k or 1920"),
  },
  async ({ region, size }) => {
    const data = await fetchJson(`${BASE_URL}/feed/today.json?region=${encodeURIComponent(region)}`);
    const wp = data.wallpaper;
    if (!wp) throw new Error(`No wallpaper available for region ${region}`);

    const saved = await downloadToDisk(wp, data.region, size);
    const targetDesktop = await applyDesktopWallpaper(saved.targetPath);
    const result = {
      desktop: targetDesktop,
      region: data.region,
      date: wp.date,
      title: wp.title,
      credit: wp.credit,
      pageUrl: wp.pageUrl,
      savedPath: saved.targetPath,
    };
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result,
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
