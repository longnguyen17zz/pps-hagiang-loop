import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { composeCall, isOwnProject, projectName } from './local-target.mjs';

export const root = fileURLToPath(new URL('../../', import.meta.url));

// Đọc .env ở gốc trước, để giá trị script kiểm tra cũng là giá trị docker compose dùng.
const envFile = `${root}.env`;
if (existsSync(envFile)) process.loadEnvFile(envFile);

/**
 * @param {string} message
 * @returns {never}
 */
export function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

/** Địa chỉ Docker đang dùng. Dừng nếu Docker chưa mở. */
export function dockerEndpoint() {
  const ping = spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], { encoding: 'utf8' });
  if (ping.error) stop('Chưa cài Docker Desktop, hoặc cần mở lại Terminal sau khi cài.');
  if (ping.status !== 0) stop('Docker chưa chạy. Mở Docker Desktop, đợi báo "running" rồi chạy lại.');
  if (process.env.DOCKER_HOST) return process.env.DOCKER_HOST;
  const context = spawnSync('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'], { encoding: 'utf8' });
  return context.stdout.trim();
}

/**
 * Chạy docker compose của dự án này. Dừng nếu tên project là của dự án khác hoặc lệnh lỗi.
 * @param {string[]} args
 * @param {{ input?: string, capture?: boolean }} [options]
 */
export function compose(args, { input, capture = false } = {}) {
  if (!isOwnProject(projectName(process.env))) {
    stop('COMPOSE_PROJECT_NAME phải là "rider-trip" hoặc bắt đầu bằng "rider-trip-", chỉ gồm chữ thường, số và dấu gạch.');
  }
  const call = composeCall(process.env, args);
  const result = spawnSync('docker', call.args, {
    cwd: root,
    env: call.env,
    encoding: 'utf8',
    input,
    stdio: [input === undefined ? 'ignore' : 'pipe', capture ? 'pipe' : 'inherit', 'inherit'],
  });
  if (result.status !== 0) {
    stop(`Lệnh "docker compose ${args[0]}" bị lỗi. Đọc dòng báo lỗi ở trên và mục "Lỗi hay gặp" trong README.md.`);
  }
  return result.stdout;
}
