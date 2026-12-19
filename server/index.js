#!/usr/bin/env node

/**
 * FreeLLMAPI MCP Server
 * Provides tools for embeddings, TTS, STT, image generation, and web search
 * Auto-saves binary outputs (images, audio) directly to disk.
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.FREELLMAPI_BASE_URL || 'http://127.0.0.1:31415';
const API_KEY = process.env.FREELLMAPI_API_KEY || '';
const OUTPUT_DIR = process.env.FREELLMAPI_OUTPUT_DIR || process.cwd();

const server = new Server(
  {
    name: 'freellmapi-mcp',
    version: '1.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

async function callFreeLLMAPI(endpoint, body) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

const tools = [
  {
    name: 'freellmapi__embeddings',
    description: 'Generate embeddings untuk teks menggunakan FreeLLMAPI.',
    inputSchema: {
      type: 'object',
      properties: {
        input: {
          type: 'array',
          items: { type: 'string' },
          description: 'Teks yang akan dijadikan embeddings',
        },
        model: {
          type: 'string',
          description: 'Model embeddings (default: auto)',
          default: 'auto',
        },
      },
      required: ['input'],
    },
  },
  {
    name: 'freellmapi__text_to_speech',
    description: 'Konversi teks ke audio (MP3) menggunakan FreeLLMAPI dan otomatis menyimpan ke file MP3.',
    inputSchema: {
      type: 'object',
      properties: {
        input: {
          type: 'string',
          description: 'Teks yang akan diubah menjadi audio',
        },
        filename: {
          type: 'string',
          description: 'Nama file output (opsional, default: speech_<timestamp>.mp3)',
        },
        model: {
          type: 'string',
          description: 'Model TTS (default: auto)',
          default: 'auto',
        },
      },
      required: ['input'],
    },
  },
  {
    name: 'freellmapi__speech_to_text',
    description: 'Konversi audio ke teks menggunakan FreeLLMAPI.',
    inputSchema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          description: 'Path file audio atau base64 string',
        },
        model: {
          type: 'string',
          description: 'Model STT (default: auto)',
          default: 'auto',
        },
      },
      required: ['file'],
    },
  },
  {
    name: 'freellmapi__image_generation',
    description: 'Hasilkan gambar dari prompt menggunakan FreeLLMAPI dan otomatis menyimpan ke file PNG/JPG.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Prompt untuk menghasilkan gambar',
        },
        filename: {
          type: 'string',
          description: 'Nama file output (opsional, default: image_<timestamp>.png)',
        },
        model: {
          type: 'string',
          description: 'Model image generation (default: auto)',
          default: 'auto',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'freellmapi__web_search',
    description: 'Lakukan pencarian web menggunakan FreeLLMAPI.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Query pencarian',
        },
      },
      required: ['query'],
    },
  },
];

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: tools, nextCursor: undefined };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'freellmapi__embeddings':
        const embeddingResult = await callFreeLLMAPI('/v1/embeddings', {
          model: args.model || 'auto',
          input: args.input,
        });
        return {
          content: [{ type: 'text', text: JSON.stringify(embeddingResult, null, 2) }],
        };

      case 'freellmapi__text_to_speech':
        const ttsRes = await fetch(`${BASE_URL}/v1/audio/speech`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY,
          },
          body: JSON.stringify({
            model: args.model || 'auto',
            input: args.input,
          }),
        });
        if (!ttsRes.ok) throw new Error(`TTS error! status: ${ttsRes.status}`);
        const audioBuffer = await ttsRes.buffer();

        const audioFilename = args.filename || `speech_${Date.now()}.mp3`;
        const audioPath = path.resolve(OUTPUT_DIR, audioFilename);
        fs.writeFileSync(audioPath, audioBuffer);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Audio berhasil disimpan ke file`,
                filepath: audioPath,
                size: audioBuffer.length,
              }, null, 2),
            },
          ],
        };

      case 'freellmapi__speech_to_text':
        let fileStream;
        const filePathOrData = args.file;
        if (fs.existsSync(filePathOrData)) {
          fileStream = fs.createReadStream(filePathOrData);
        } else {
          // Asumsikan base64
          const buffer = Buffer.from(filePathOrData, 'base64');
          const tempPath = path.resolve(OUTPUT_DIR, `temp_audio_${Date.now()}.mp3`);
          fs.writeFileSync(tempPath, buffer);
          fileStream = fs.createReadStream(tempPath);
        }

        const FormData = require('form-data');
        const form = new FormData();
        form.append('file', fileStream);
        form.append('model', args.model || 'auto');

        const sttRes = await fetch(`${BASE_URL}/v1/audio/transcriptions`, {
          method: 'POST',
          headers: {
            'X-API-Key': API_KEY,
            ...form.getHeaders(),
          },
          body: form,
        });
        if (!sttRes.ok) throw new Error(`STT error! status: ${sttRes.status}`);
        const sttJson = await sttRes.json();
        return {
          content: [{ type: 'text', text: JSON.stringify(sttJson, null, 2) }],
        };

      case 'freellmapi__image_generation':
        const imageRes = await fetch(`${BASE_URL}/v1/images/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY,
          },
          body: JSON.stringify({
            model: args.model || 'auto',
            prompt: args.prompt,
          }),
        });
        if (!imageRes.ok) throw new Error(`Image generation error! status: ${imageRes.status}`);
        const imageJson = await imageRes.json();

        let savedPath = null;
        if (imageJson.data && imageJson.data[0] && imageJson.data[0].b64_json) {
          const imgBuffer = Buffer.from(imageJson.data[0].b64_json, 'base64');
          const imgFilename = args.filename || `image_${Date.now()}.png`;
          savedPath = path.resolve(OUTPUT_DIR, imgFilename);
          fs.writeFileSync(savedPath, imgBuffer);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: savedPath ? `Gambar berhasil disimpan ke file` : 'Gambar dihasilkan tanpa base64',
                filepath: savedPath,
                api_response: imageJson,
              }, null, 2),
            },
          ],
        };

      case 'freellmapi__web_search':
        const searchResult = await callFreeLLMAPI('/v1/search', { query: args.query });
        return {
          content: [{ type: 'text', text: JSON.stringify(searchResult, null, 2) }],
        };

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    throw new Error(`Error calling tool ${name}: ${error.message}`);
  }
});

server.onerror = (error) => {
  console.error('[MCP Error]', error);
};

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('FreeLLMAPI MCP Server running...');
}

run().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
