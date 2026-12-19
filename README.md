# BingWalls MCP Server

[![BingWalls MCP server](https://glama.ai/mcp/servers/bingwalls/bingwalls-mcp/badge)](https://glama.ai/mcp/servers/bingwalls/bingwalls-mcp)

Official **Model Context Protocol (MCP)** server for **[BingWalls](https://bingwalls.com/)** — connect Claude Desktop, Cursor, VS Code Copilot, Antigravity, or ChatGPT to daily **4K Microsoft Bing Wallpapers**, background stories, and regional archives across **15 countries**.

- 🌐 **Website:** [bingwalls.com](https://bingwalls.com/)
- 📖 **Developer & API Docs:** [bingwalls.com/developers](https://bingwalls.com/developers)
- 🔗 **Remote HTTP MCP Endpoint:** `https://bingwalls.com/mcp`
- 🖥️ **Desktop Shell Scripts:** [bingwalls/bing-wallpaper-scripts](https://github.com/bingwalls/bing-wallpaper-scripts)

---

## Option 1: Remote HTTP MCP *(Zero Install)*

No Node.js or local installation needed. Point any remote-capable MCP client to `https://bingwalls.com/mcp`:

```json
{
  "mcpServers": {
    "bingwalls": {
      "url": "https://bingwalls.com/mcp"
    }
  }
}
```

---

## Option 2: Local `stdio` MCP *(Includes Download & Set Desktop Wallpaper)*

Run directly with `npx` from GitHub (Node.js 18+):

```json
{
  "mcpServers": {
    "bingwalls": {
      "command": "npx",
      "args": ["-y", "github:bingwalls/bingwalls-mcp"]
    }
  }
}
```

---

## Available Tools

| Tool | Transport | Description |
| :--- | :--- | :--- |
| `get_today_wallpaper` | `HTTP` + `stdio` | Get today's 4K Bing wallpaper, headline, story, photographer credit, and canonical page URL (`en-US`, `ja-JP`, `de-DE`, etc.) |
| `list_recent_wallpapers` | `HTTP` + `stdio` | List up to 30 recent days with metadata so an AI assistant can match wallpapers by mood, region, or subject |
| `list_regions` | `HTTP` + `stdio` | List all 15 supported Bing markets, JSON feeds, and RSS 2.0 URLs |
| `download_wallpaper` | `stdio` | Download today's 4K, 1920px, or mobile wallpaper locally (defaults to `~/Pictures/BingWalls`) |
| `set_desktop_wallpaper` | `stdio` | Download and apply today's 4K Bing wallpaper on **macOS**, **Linux** (GNOME, KDE Plasma, `feh`), or **Windows** |

---

## Example Prompts

- *"Show me today's Bing wallpaper from Japan and tell me the story behind it."*
- *"Check the last 14 days of Bing wallpapers and pick one with snow or mountains."*
- *"Set today's German 4K Bing wallpaper as my desktop background."*

---

## Supported Regions (15)

`en-US`, `en-GB`, `de-DE`, `fr-FR`, `ja-JP`, `en-IN`, `en-CA`, `en-AU`, `zh-CN`, `es-ES`, `it-IT`, `pt-BR`, `en-NZ`, `en-SG`, `en-WS`

---

## Glama Listing

View this server on **[Glama](https://glama.ai/mcp/servers/bingwalls/bingwalls-mcp)** to:

- Browse the server's tools and check its quality score
- Test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

---

## License

MIT ([LICENSE](LICENSE)). Images remain copyright of their respective photographers via Microsoft Bing.
