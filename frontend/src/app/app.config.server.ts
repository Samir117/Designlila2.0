import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { env } from 'node:process';
import { API_BASE_URL } from './core/api/api.service';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

function getServerApiBaseUrl(): string {
  const configuredOrigin = env['DESIGNLILA_API_ORIGIN']?.trim();
  if (!configuredOrigin) {
    throw new Error(
      'Set DESIGNLILA_API_ORIGIN to the public API origin before building prerendered pages.',
    );
  }

  let origin: URL;
  try {
    origin = new URL(configuredOrigin);
  } catch {
    throw new Error(
      'DESIGNLILA_API_ORIGIN must be a valid origin, such as https://dev.designlila.com.',
    );
  }

  const isLocalHttp =
    origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname);
  if (
    (origin.protocol !== 'https:' && !isLocalHttp) ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash
  ) {
    throw new Error(
      'DESIGNLILA_API_ORIGIN must be an HTTPS origin (HTTP is allowed only for localhost), without a path or credentials.',
    );
  }

  return new URL('/api/v1', origin).href.replace(/\/$/, '');
}

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: API_BASE_URL, useFactory: getServerApiBaseUrl },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
