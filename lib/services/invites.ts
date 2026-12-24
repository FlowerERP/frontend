import { InviteState, InviteStatus, StoreInvite } from '../types';
import { normalizeBaseSalary } from '../utils/salary';
import { canUseStorage, readJson, storageKey, writeJson } from './storage';

const INVITES_KEY = storageKey('invites');
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let cachedInvites: StoreInvite[] | null = null;

const readInvites = (): StoreInvite[] => {
  if (cachedInvites) return cachedInvites;

  const parsed = readJson<StoreInvite[]>(INVITES_KEY, []);
  cachedInvites = Array.isArray(parsed) ? parsed : [];

  return cachedInvites;
};

const writeInvites = (invites: StoreInvite[]): void => {
  cachedInvites = invites;
  writeJson(INVITES_KEY, invites);

  if (canUseStorage()) {
    window.dispatchEvent(new Event('invites-updated'));
  }
};

const generateToken = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
};

export const resolveInviteStatus = (invite: StoreInvite): InviteStatus => {
  if (invite.status !== 'active') return invite.status;

  return new Date(invite.expiresAt).getTime() <= Date.now() ? 'expired' : 'active';
};

export const getInvitesSnapshot = (): StoreInvite[] => readInvites();

export const getInviteState = (token: string): InviteState => {
  const invite = readInvites().find((item) => item.token === token) ?? null;
  if (!invite) {
    return { invite: null, status: 'missing' };
  }

  return { invite, status: resolveInviteStatus(invite) };
};

export const createInvite = (ownerId: string, baseSalary = 0): StoreInvite => {
  const createdAt = new Date();
  const invite: StoreInvite = {
    id: crypto.randomUUID(),
    token: generateToken(),
    ownerId,
    status: 'active',
    createdAt: createdAt.toISOString(),
    expiresAt: new Date(createdAt.getTime() + INVITE_TTL_MS).toISOString(),
    baseSalary: normalizeBaseSalary(baseSalary),
  };

  writeInvites([...readInvites(), invite]);

  return invite;
};

export const revokeInvite = (inviteId: string): void => {
  const invites = readInvites();
  const invite = invites.find((item) => item.id === inviteId);
  if (!invite || resolveInviteStatus(invite) !== 'active') return;

  writeInvites(
    invites.map((item) => (item.id === inviteId ? { ...item, status: 'revoked' } : item)),
  );
};

export const consumeInvite = (token: string, userId: string): StoreInvite => {
  const state = getInviteState(token);
  if (!state.invite || state.status !== 'active') {
    throw new Error('Приглашение недействительно');
  }

  const updated: StoreInvite = {
    ...state.invite,
    status: 'used',
    usedBy: userId,
    usedAt: new Date().toISOString(),
  };

  writeInvites(
    readInvites().map((item) => (item.id === updated.id ? updated : item)),
  );

  return updated;
};

export const subscribeToInvites = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('invites-updated', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('invites-updated', callback);
  };
};
