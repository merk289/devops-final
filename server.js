import { createApp } from './app.js';

const server = createApp();
server.listen(3000, '0.0.0.0');
process.on('SIGTERM', () => server.close());
