/**
 * WebSocket Adapter
 * Unified interface for Cloudflare Workers and Node.js
 */

export interface WSAdapter {
  upgrade(request: Request): Promise<Response>;
  broadcast(message: string): void;
  close(): void;
}

/**
 * Cloudflare Workers WebSocket Implementation
 */
export class CloudflareWSAdapter implements WSAdapter {
  private connections: Set<any> = new Set();

  async upgrade(request: Request): Promise<Response> {
    try {
      const webSocketPair = new (globalThis as any).WebSocketPair();
      const client = webSocketPair[1];

      // Store connection for broadcasting
      this.connections.add(client);

      // Handle client close
      client.addEventListener('close', () => {
        this.connections.delete(client);
      });

      return new Response(null, {
        status: 101,
        webSocket: webSocketPair[0]
      });
    } catch (error) {
      console.error('WebSocket upgrade failed:', error);
      return new Response('WebSocket upgrade failed', { status: 400 });
    }
  }

  broadcast(message: string): void {
    for (const client of this.connections) {
      try {
        client.send(message);
      } catch (error) {
        console.error('Failed to send message:', error);
      }
    }
  }

  close(): void {
    for (const client of this.connections) {
      try {
        client.close();
      } catch (error) {
        console.error('Failed to close connection:', error);
      }
    }
    this.connections.clear();
  }
}

/**
 * Node.js WebSocket Implementation (using 'ws' package)
 */
import type WebSocket from 'ws';
import type { Server as WSServer } from 'ws';

export class NodeWSAdapter implements WSAdapter {
  private wss: WSServer | null = null;
  private httpServer: any = null;

  constructor(httpServer?: any) {
    this.httpServer = httpServer;
    if (httpServer) {
      this.initialize();
    }
  }

  private initialize() {
    try {
      const WebSocketModule = require('ws');
      this.wss = new WebSocketModule.Server({ server: this.httpServer });
      console.log('✅ WebSocket server initialized for Node.js');
    } catch (error) {
      console.error('Failed to initialize WebSocket server:', error);
    }
  }

  async upgrade(request: Request): Promise<Response> {
    // برای Node.js، بیشتر توسط middleware (مثل ws package) handle می‌شود
    // این متد برای compatibility interface است
    throw new Error(
      'Use ws middleware for Node.js. This is not applicable for HTTP-only upgrade.'
    );
  }

  broadcast(message: string): void {
    if (!this.wss) {
      console.warn('WebSocket server not initialized');
      return;
    }

    this.wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === 1) { // OPEN
        try {
          client.send(message);
        } catch (error) {
          console.error('Failed to send message:', error);
        }
      }
    });
  }

  close(): void {
    if (this.wss) {
      this.wss.close(() => {
        console.log('WebSocket server closed');
      });
    }
  }
}

/**
 * Factory function to create appropriate adapter
 */
export function createWSAdapter(
  isCloudflare: boolean,
  httpServer?: any
): WSAdapter {
  if (isCloudflare) {
    console.log('📡 Using Cloudflare WebSocket adapter');
    return new CloudflareWSAdapter();
  } else {
    console.log('📡 Using Node.js WebSocket adapter');
    return new NodeWSAdapter(httpServer);
  }
}
