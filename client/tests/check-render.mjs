import React from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer } from 'vite';

const server = await createServer({ configFile: 'client/vite.config.js', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { App } = await server.ssrLoadModule('/src/App.jsx');
  for (const path of ['/', '/products', '/products/rice-well-milled-1kg', '/markets', '/markets/demo-north', '/about', '/basket', '/sign-in', '/create-account', '/reset-password', '/profile', '/submit', '/my-submissions', '/admin', '/admin/reports', '/admin/products', '/admin/markets']) {
    const stream = await renderToReadableStream(
      React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(App)),
    );
    await stream.allReady;
    const markup = await new Response(stream).text();
    if (!markup.includes('PresyoNatin') || !markup.includes('<main')) throw new Error(`Route did not render: ${path}`);
    if (['/submit', '/my-submissions', '/profile', '/sign-in'].includes(path) && markup.includes('Available in Phase')) throw new Error(`Placeholder remains: ${path}`);
    console.log('PASS', path);
  }
} finally {
  await server.close();
}
