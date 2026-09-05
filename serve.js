import { preview } from 'astro';

const server = await preview({
  server: {
    port: 4321,
    host: '127.0.0.1'
  }
});

console.log('Fotoku preview server running at http://127.0.0.1:4321');
