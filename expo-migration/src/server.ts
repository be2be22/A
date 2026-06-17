import { init, initHttp, initWs } from '@init';
import {
	fallback,
	serveIcon,
	renderSecrets,
	handlePanel,
	handleSubscriptions,
	handleLogin,
	logout,
	renderError,
	handleWebsocket,
	handleDoH,
	handleProxyIPs
} from '@handlers';

/**
 * Expo/Node.js Server Entry Point
 * Compatible with Fastify/Express frameworks
 */
export async function handleRequest(request: Request, env: Env): Promise<Response> {
	try {
		const upgradeHeader = request.headers.get('Upgrade');
		init(request, env);

		if (upgradeHeader === 'websocket') {
			initWs(env);
			return await handleWebsocket(request);
		} else {
			initHttp(request, env);
			const { pathName } = globalThis.globalConfig;
			const path = pathName.split('/')[1];

			switch (path) {
				case 'panel':
					return await handlePanel(request, env);

				case 'sub':
					return await handleSubscriptions(request, env);

				case 'login':
					return await handleLogin(request, env);

				case 'logout':
					return logout();

				case 'secrets':
					return await renderSecrets();

				case 'favicon.ico':
					return await serveIcon();

				case 'dns-query':
					return await handleDoH(request);

				case 'proxy-ip':
					return await handleProxyIPs(request, env);

				default:
					return await fallback(request);
			}
		}
	} catch (error) {
		return await renderError(error);
	}
}

// Fastify Integration
import Fastify from 'fastify';

const fastify = Fastify({ logger: true });

// تبدیل Fastify Request به Web Request
fastify.all('*', async (request, reply) => {
	try {
		const url = `${request.protocol}://${request.hostname}${request.url}`;
		const webRequest = new Request(url, {
			method: request.method,
			headers: request.headers as HeadersInit,
			body: request.method !== 'GET' && request.method !== 'HEAD' 
				? JSON.stringify(request.body)
				: undefined
		});

		const env = globalThis.appEnv || {};
		const response = await handleRequest(webRequest, env);

		reply.type(response.headers.get('content-type') || 'application/json');
		reply.status(response.status);
		reply.send(await response.text());
	} catch (error) {
		console.error('Server error:', error);
		reply.status(500);
		reply.send({ error: 'Internal Server Error' });
	}
});

export async function startServer(port = 3000) {
	try {
		await fastify.listen({ port, host: '0.0.0.0' });
		console.log(`🚀 Server running on port ${port}`);
	} catch (err) {
		console.error('Server startup error:', err);
		process.exit(1);
	}
}

// CLI Entry Point
if (import.meta.main) {
	const port = parseInt(process.env.PORT || '3000');
	startServer(port);
}
