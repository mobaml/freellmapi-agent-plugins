#!/usr/bin/env node

/**
 * FreeLLMAPI MCP Server
 * Provides tools for embeddings, TTS, STT, image generation, and web search
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const fetch = require('node-fetch');

const BASE_URL = process.env.FREELLMAPI_BASE_URL || 'http://127.0.0.1:31415';
const API_KEY = process.env.FREELLMAPI_API_KEY || '';

const server = new Server(
  {
    name: 'freellmapi-mcp',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Helper function untuk mengirim request ke FreeLLMAPI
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

// Helper untuk GET request
async function getFreeLLMAPI(endpoint) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      'X-API-Key': API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Daftar tools
const tools = [
  {
    name: 'freellmapi__embeddings',
    description: 'Generate embeddings untuk teks menggunakan FreeLLMAPI. Parameters: input (string atau array string), model (opsional, default: auto)',
    inputSchema: {
      type: 'object',
      properties: {
        input: {
          type: 'array',
          items: { type: 'string' },
          description: 'Teks yang akan dijadikan embeddings (bisa satu string atau array string)',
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
    description: 'Konversi teks ke audio (MP3) menggunakan FreeLLMAPI. Parameters: input (string), model (opsional)',
    inputSchema: {
      type: 'object',
      properties: {
        input: {
          type: 'string',
          description: 'Teks yang akan diubah menjadi audio',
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
    description: 'Konversi audio ke teks menggunakan FreeLLMAPI. Parameters: file (base64 encoded audio file)',
    inputSchema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          description: 'File audio dalam format base64 (MP3, WAV, dll)',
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
    description: 'Hasilkan gambar dari prompt menggunakan FreeLLMAPI. Parameters: prompt (string), model (opsional)',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Prompt untuk menghasilkan gambar',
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
    description: 'Lakukan pencarian web menggunakan FreeLLMAPI. Parameters: query (string)',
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

// Handler listing tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: tools, nextCursor: undefined };
});

// Handler calling tools
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'freellmapi__embeddings':
        const embeddingBody = {
          model: args.model || 'auto',
          input: args.input,
        };
        const embeddingResult = await callFreeLLMAPI('/v1/embeddings', embeddingBody);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(embeddingResult, null, 2),
            },
          ],
        };

      case 'freellmapi__text_to_speech':
        const ttsBody = {
          model: args.model || 'auto',
          input: args.input,
        };
        const ttsResult = await fetch(`${BASE_URL}/v1/audio/speech`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY,
          },
          body: JSON.stringify(ttsBody),
        });
        if (!ttsResult.ok) {
          throw new Error(`TTS error! status: ${ttsResult.status}`);
        }
        const audioBuffer = await ttsResult.buffer();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                format: 'mp3',
                size: audioBuffer.length,
                base64: audioBuffer.toString('base64'),
              }),
            },
          ],
        };

      case 'freellmapi__speech_to_text':
        // Untuk STT, butuh multipart form-data
        // Karena MCP tidak support binary langsung, gunakan base64
        const sttBody = {
          model: args.model || 'auto',
          file: args.file,
        };
        const sttResult = await fetch(`${BASE_URL}/v1/audio/transcriptions`, {
          method: 'POST',
          headers: {
            'X-API-Key': API_KEY,
          },
          body: JSON.stringify(sttBody),
        });
        if (!sttResult.ok) {
          throw new Error(`STT error! status: ${sttResult.status}`);
        }
        const sttJson = await sttResult.json();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(sttJson, null, 2),
            },
          ],
        };

      case 'freellmapi__image_generation':
        const imageBody = {
          model: args.model || 'auto',
          prompt: args.prompt,
        };
        const imageResult = await fetch(`${BASE_URL}/v1/images/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': API_KEY,
          },
          body: JSON.stringify(imageBody),
        });
        if (!imageResult.ok) {
          throw new Error(`Image generation error! status: ${imageResult.status}`);
        }
        const imageJson = await imageResult.json();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(imageJson, null, 2),
            },
          ],
        };

      case 'freellmapi__web_search':
        const searchBody = {
          query: args.query,
        };
        const searchResult = await callFreeLLMAPI('/v1/search', searchBody);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(searchResult, null, 2),
            },
          ],
        };

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    throw new Error(`Error calling tool ${name}: ${error.message}`);
  }
});

// Error handler
server.onerror = (error) => {
  console.error('[MCP Error]', error);
};

// Run server
async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('FreeLLMAPI MCP Server running...');
}

run().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});