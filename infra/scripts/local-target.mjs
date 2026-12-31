const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** @typedef {Record<string, string | undefined>} Env */

/** @param {string} url */
function hostOf(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/** @param {string} endpoint Địa chỉ Docker, ví dụ unix:///var/run/docker.sock */
function isLocalDocker(endpoint) {
  if (endpoint.startsWith('unix:///') || endpoint.startsWith('npipe:////./')) return true;
  // hostname chỉ được đọc chắc chắn với http, nên đổi tcp:// thành http:// trước.
  return endpoint.startsWith('tcp://') && LOCAL_HOSTS.has(hostOf(endpoint.replace('tcp://', 'http://')));
}

/**
 * Tên project compose. Mọi lệnh compose phải đi qua `composeCall` để dùng đúng tên này.
 * @param {Env} env
 */
export function projectName(env) {
  return env.COMPOSE_PROJECT_NAME || 'rider-trip';
}

/** @param {string} project */
export function isOwnProject(project) {
  return /^rider-trip(-[a-z0-9][a-z0-9_-]*)?$/.test(project);
}

/**
 * Tham số và biến môi trường cho một lệnh docker compose. Tên project và file cấu hình truyền rõ,
 * bỏ các biến cho phép compose đọc một file .env khác với file script đã kiểm tra.
 * @param {Env} env
 * @param {string[]} args
 */
export function composeCall(env, args) {
  const safeEnv = { ...env };
  delete safeEnv.COMPOSE_ENV_FILES;
  delete safeEnv.COMPOSE_DISABLE_ENV_FILE;
  return {
    args: ['compose', '-p', projectName(env), '-f', 'docker-compose.yml', ...args],
    env: safeEnv,
  };
}

/**
 * Lý do không được xóa cơ sở dữ liệu. Trả về null khi đích đúng là máy dev cục bộ.
 * @param {Env} env
 * @param {string} dockerEndpoint
 * @returns {string | null}
 */
export function refuseReason(env, dockerEndpoint) {
  if (env.NODE_ENV === 'production') return 'NODE_ENV đang là "production".';
  if (!isLocalDocker(dockerEndpoint)) return 'Docker đang trỏ tới máy khác, không phải máy này.';
  if (env.DATABASE_URL && !LOCAL_HOSTS.has(hostOf(env.DATABASE_URL))) {
    return 'DATABASE_URL đang trỏ tới máy khác, không phải máy này.';
  }
  if (!isOwnProject(projectName(env))) return 'COMPOSE_PROJECT_NAME là của dự án khác.';
  return null;
}
