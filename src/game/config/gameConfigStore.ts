import { DEFAULT_GAME_CONFIG, normalizeGameConfig, type GameConfig } from './gameConfig';

const STORAGE_KEY = 'codex-gamemaker.config.v1';

let currentConfig: GameConfig = loadConfig();
const listeners = new Set<(config: GameConfig) => void>();

function loadConfig(): GameConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GAME_CONFIG;
    return normalizeGameConfig(JSON.parse(raw) as Partial<GameConfig>);
  } catch {
    return DEFAULT_GAME_CONFIG;
  }
}

export const getGameConfig = () => currentConfig;

export const setGameConfig = (config: GameConfig) => {
  currentConfig = normalizeGameConfig(config);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentConfig, null, 2));
  listeners.forEach((listener) => listener(currentConfig));
};

export const resetGameConfig = () => setGameConfig(DEFAULT_GAME_CONFIG);

export const subscribeGameConfig = (listener: (config: GameConfig) => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
