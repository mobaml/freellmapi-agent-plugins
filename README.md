# FreeLLMAPI MCP Plugin

Plugin MCP lintas-platform untuk mengakses layanan FreeLLMAPI sebagai tools native AI agen.

## Fitur Tools

- **embeddings** - Generate embeddings untuk teks
- **text_to_speech** - Konversi teks ke audio (MP3)
- **speech_to_text** - Konversi audio ke teks
- **image_generation** - Hasilkan gambar dari prompt
- **web_search** - Lakukan pencarian web

## Instalasi

### Claude Desktop & Code
1. Buka panel Plugin → Add Marketplace
2. Masukkan: `UlulAzmi/freellmapi-agent-plugins`
3. Sync, lalu pasang `freellmapi-mcp`

### Codex/ChatGPT
```bash
codex plugin marketplace add UlulAzmi/freellmapi-agent-plugins
codex plugin install freellmapi-mcp@UlulAzmi/freellmapi-agent-plugins
```

### Cursor
1. Buka plugin marketplace Cursor
2. Tambahkan marketplace: `UlulAzmi/freellmapi-agent-plugins`
3. Pasang plugin `freellmapi-mcp`

### Gemini CLI
```bash
gemini extensions install https://github.com/UlulAzmi/freellmapi-agent-plugins
```

## Cara Pakai

Setelah dipasang, tools tersedia secara otomatis. Agen bisa memanggil:

- `mcp__freellmapi_mcp__freellmapi__embeddings`
- `mcp__freellmapi_mcp__freellmapi__text_to_speech`
- `mcp__freellmapi_mcp__freellmapi__speech_to_text`
- `mcp__freellmapi_mcp__freellmapi__image_generation`
- `mcp__freellmapi_mcp__freellmapi__web_search`

## Konfigurasi

API key dan base URL sudah di-set secara default. Untuk mengubah, edit file `.env` di folder server atau set environment variable:

- `FREELLMAPI_BASE_URL` - Base URL FreeLLMAPI (default: `http://127.0.0.1:31415`)
- `FREELLMAPI_API_KEY` - API key untuk otentikasi

## Pengembangan

```bash
cd server
npm install
npm start
```

## Lisensi

MIT - Dibuat oleh Ulul Azmi

🤖 Generated with [Claude Code](https://claude.com/claude-code)