import { JwtPayload } from '../types';

const SECRET = 'flower-shop-demo-secret-key-change-in-production';
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

const encoder = new TextEncoder();

const bytesToHex = (bytes: Uint8Array): string => {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

const base64UrlEncode = (input: Uint8Array | string): string => {
  const bytes = typeof input === 'string' ? encoder.encode(input) : input;
  let binary = '';

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

const base64UrlDecode = (input: string): string => {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

  return new TextDecoder().decode(bytes);
};

const importSecretKey = async (): Promise<CryptoKey> => {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
};

const signData = async (data: string): Promise<string> => {
  const key = await importSecretKey();
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));

  return base64UrlEncode(new Uint8Array(signature));
};

export const signToken = async (
  payload: Omit<JwtPayload, 'iat' | 'exp'>,
  ttlSeconds: number = TOKEN_TTL_SECONDS,
): Promise<string> => {
  const issuedAt = Math.floor(Date.now() / 1000);
  const fullPayload: JwtPayload = {
    ...payload,
    iat: issuedAt,
    exp: issuedAt + ttlSeconds,
  };
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = await signData(`${header}.${body}`);

  return `${header}.${body}.${signature}`;
};

export const verifyToken = async (token: string): Promise<JwtPayload | null> => {
  if (!token || typeof crypto === 'undefined' || !crypto.subtle) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, body, signature] = parts;

  try {
    const expectedSignature = await signData(`${header}.${body}`);
    if (expectedSignature !== signature) return null;

    const payload = JSON.parse(base64UrlDecode(body)) as JwtPayload;
    if (!payload || typeof payload.sub !== 'string' || typeof payload.exp !== 'number') {
      return null;
    }

    if (payload.exp * 1000 <= Date.now()) return null;

    return payload;
  } catch (error) {
    console.error('Не удалось проверить JWT', error);
    return null;
  }
};

export { bytesToHex, TOKEN_TTL_SECONDS };
