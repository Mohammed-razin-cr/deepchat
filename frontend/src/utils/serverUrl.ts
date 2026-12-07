import { Capacitor } from '@capacitor/core';

const SERVER_URL_KEY = 'deepchat_server_url';
const NATIVE_TOKEN_KEY = 'deepchat_auth_token';
const DEFAULT_ANDROID_EMULATOR_URL = 'http://10.0.2.2:3000';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function getServerBaseUrl(): string {
  if (!isNativeApp()) return '';
  const stored = localStorage.getItem(SERVER_URL_KEY)?.trim() || DEFAULT_ANDROID_EMULATOR_URL;
  return stored.replace(/\/+$/, '');
}

export function setServerBaseUrl(rawUrl: string): string {
  const cleaned = rawUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/.+/.test(cleaned)) {
    throw new Error('Server URL must start with http:// or https://');
  }
  localStorage.setItem(SERVER_URL_KEY, cleaned);
  return cleaned;
}

export function getNativeToken(): string | null {
  if (!isNativeApp()) return null;
  return localStorage.getItem(NATIVE_TOKEN_KEY);
}

export function setNativeToken(token: string | null): void {
  if (!isNativeApp()) return;
  if (token) {
    localStorage.setItem(NATIVE_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(NATIVE_TOKEN_KEY);
  }
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${getServerBaseUrl()}${path}`;
}

export function wsUrl(path: string): string {
  const base = getServerBaseUrl();
  const token = getNativeToken();
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  if (base) {
    const wsBase = base.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://');
    return `${wsBase}${path}${query}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${path}`;
}

export function resolveAssetUrl(path: string): string;
export function resolveAssetUrl(path: string | null | undefined): string | undefined;
export function resolveAssetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//.test(path)) return path;
  if (!isNativeApp()) return path;
  const full = apiUrl(path);
  const token = getNativeToken();
  if (!token) return full;
  const sep = full.includes('?') ? '&' : '?';
  return `${full}${sep}token=${encodeURIComponent(token)}`;
}
