import 'reflect-metadata';
import { createApp } from './app.ts';
import { readConfig, type Config } from './config.ts';

let config: Config;
try {
  config = readConfig(process.env);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}
const app = await createApp(config);
await app.listen(config.API_PORT, config.API_HOST);
console.log(`API đang chạy: http://${config.API_HOST}:${config.API_PORT}/health`);
