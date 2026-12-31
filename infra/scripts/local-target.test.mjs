import { describe, expect, it } from 'vitest';
import { composeCall, projectName, refuseReason } from './local-target.mjs';

const pipe = 'npipe:////./pipe/dockerDesktopLinuxEngine';
const devUrl = 'postgres://rider:rider_dev@127.0.0.1:5442/rider_trip';

describe('db:reset chỉ chạy trên máy dev', () => {
  it.each([
    ['Windows', {}, pipe],
    ['macOS', {}, 'unix:///Users/an/.docker/run/docker.sock'],
    ['Docker qua cổng cục bộ', {}, 'tcp://127.0.0.1:2375'],
    ['có .env của máy dev', { DATABASE_URL: devUrl }, pipe],
    ['bản chép thứ hai', { COMPOSE_PROJECT_NAME: 'rider-trip-thu' }, pipe],
  ])('cho chạy: %s', (_name, env, docker) => {
    expect(refuseReason(env, docker)).toBeNull();
  });

  it.each([
    ['production', { NODE_ENV: 'production' }, pipe],
    ['Docker qua ssh', {}, 'ssh://root@example.com'],
    ['Docker máy khác', {}, 'tcp://10.0.0.5:2375'],
    ['Docker máy khác giả tên localhost', {}, 'tcp://localhost.example.com:2375'],
    ['pipe máy khác', {}, 'npipe:////maychu/pipe/docker_engine'],
    ['không đọc được Docker', {}, ''],
    ['DATABASE_URL máy khác', { DATABASE_URL: 'postgres://a:b@db.example.com/rider_trip' }, pipe],
    ['DATABASE_URL viết sai', { DATABASE_URL: 'khong-phai-dia-chi' }, pipe],
    ['dự án khác', { COMPOSE_PROJECT_NAME: 'hagiang-dev' }, pipe],
    ['dự án khác tên gần giống', { COMPOSE_PROJECT_NAME: 'rider-tripadvisor' }, pipe],
  ])('từ chối: %s', (_name, env, docker) => {
    expect(refuseReason(env, docker)).toEqual(expect.any(String));
  });
});

describe('mọi lệnh compose đi đúng project đã kiểm tra', () => {
  it('truyền rõ tên project, bỏ COMPOSE_ENV_FILES và COMPOSE_DISABLE_ENV_FILE', () => {
    const env = { COMPOSE_ENV_FILES: 'khac.env', COMPOSE_DISABLE_ENV_FILE: '1', DB_PORT: '5542' };
    const call = composeCall(env, ['up', '-d']);
    expect(call.args).toEqual(['compose', '-p', 'rider-trip', '-f', 'docker-compose.yml', 'up', '-d']);
    expect(call.env).toEqual({ DB_PORT: '5542' });
  });

  it('dùng COMPOSE_PROJECT_NAME khi có, để trống thì dùng tên mặc định', () => {
    expect(composeCall({ COMPOSE_PROJECT_NAME: 'rider-trip-2' }, ['ps']).args).toContain('rider-trip-2');
    expect(projectName({ COMPOSE_PROJECT_NAME: '' })).toBe('rider-trip');
  });
});
