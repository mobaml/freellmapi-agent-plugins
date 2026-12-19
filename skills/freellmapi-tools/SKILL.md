---
name: freellmapi-tools
description: Tools untuk mengakses FreeLLMAPI - embeddings, TTS, STT, image generation, dan web search. Gunakan saat mengbutuhkan embeddings teks, konversi teks ke audio, audio ke teks, buat gambar, atau melakukan pencarian web. Semua tools sudah ter-integrasi sebagai tool native AI agen.
license: MIT
---

# FreeLLMAPI Tools

Plugin ini menyediakan 5 tools utama untuk mengakses layanan FreeLLMAPI:

## Tools yang Tersedia

1. **embeddings** - Generate embeddings untuk teks
2. **text_to_speech** - Konversi teks ke audio (MP3)
3. **speech_to_text** - Konversi audio ke teks
4. **image_generation** - Hasilkan gambar dari prompt
5. **web_search** - Lakukan pencarian web

## Cara Pakai

Agen akan secara otomatis mengakses tools ini seperti tool native lainnya. Contoh pemanggilan:

- Embeddings: `mcp__freellmapi_mcp__freellmapi__embeddings`
- TTS: `mcp__freellmapi_mcp__freellmapi__text_to_speech`
- STT: `mcp__freellmapi_mcp__freellmapi__speech_to_text`
- Image: `mcp__freellmapi_mcp__freellmapi__image_generation`
- Search: `mcp__freellmapi_mcp__freellmapi__web_search`

Semua request otomatis menyertakan API key dan base URL yang sudah dikonfigurasi.