import { SessionUser, User } from '../types';
import { getStoresForUser } from './stores';
import { consumeInvite, getInviteState } from './invites';
import { signToken, verifyToken } from './jwt';
import { canUseStorage, readJson, removeStorage, storageKey, writeJson } from './storage';

const USERS_KEY = storageKey('users');
const TOKEN_KEY = storageKey('auth-token');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MIN_PHONE_DIGITS = 10;
const MAX_PHONE_DIGITS = 15;

export class AuthError extends Error {
  field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = 'AuthError';
    this.field = field;
  }
}

let cachedUsers: User[] | null = null;
let cachedSession: SessionUser | null = null;

const readUsers = (): User[] => {
  if (cachedUsers) return cachedUsers;

  const parsed = readJson<User[]>(USERS_KEY, []);
  cachedUsers = Array.isArray(parsed) ? parsed : [];

  return cachedUsers;
};

const writeUsers = (users: User[]): void => {
  cachedUsers = users;
  writeJson(USERS_KEY, users);

  if (canUseStorage()) {
    window.dispatchEvent(new Event('users-updated'));
  }
};

export const normalizePhone = (value: string): string => value.replace(/[^\d]/g, '');

export const normalizeIdentifier = (
  raw: string,
): { type: 'email' | 'phone'; value: string } | null => {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();

    return EMAIL_PATTERN.test(email) ? { type: 'email', value: email } : null;
  }

  const digits = normalizePhone(trimmed);
  if (digits.length >= MIN_PHONE_DIGITS && digits.length <= MAX_PHONE_DIGITS) {
    return { type: 'phone', value: digits };
  }

  return null;
};

const findUserByIdentifier = (
  users: User[],
  identifier: { type: 'email' | 'phone'; value: string },
): User | undefined => {
  if (identifier.type === 'email') {
    return users.find((user) => user.email === identifier.value);
  }

  return users.find((user) => user.phone && normalizePhone(user.phone) === identifier.value);
};

const hashPassword = async (password: string): Promise<string> => {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = Array.from(saltBytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${salt}:${password}`),
  );
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return `${salt}:${hash}`;
};

const verifyPassword = async (password: string, storedHash?: string): Promise<boolean> => {
  if (!storedHash) return false;

  const [salt] = storedHash.split(':');
  if (!salt) return false;

  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${salt}:${password}`),
  );
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return `${salt}:${hash}` === storedHash;
};

const toSessionUser = (user: User): SessionUser => {
  const accessibleStoreIds = getStoresForUser(user).map((store) => store.id);

  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    ownerId: user.ownerId,
    storeIds: accessibleStoreIds,
  };
};

const validateProfileFields = (input: {
  firstName: string;
  lastName: string;
  identifier: string;
  password: string;
}): {
  firstName: string;
  lastName: string;
  identifier: { type: 'email' | 'phone'; value: string };
} => {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();

  if (!firstName) {
    throw new AuthError('Укажите имя', 'firstName');
  }
  if (!lastName) {
    throw new AuthError('Укажите фамилию', 'lastName');
  }

  const identifier = normalizeIdentifier(input.identifier);
  if (!identifier) {
    throw new AuthError('Введите корректную почту или телефон', 'identifier');
  }

  if (input.password.length < MIN_PASSWORD_LENGTH) {
    throw new AuthError(`Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`, 'password');
  }

  return { firstName, lastName, identifier };
};

const ensureIdentifierIsFree = (identifier: { type: 'email' | 'phone'; value: string }): void => {
  if (findUserByIdentifier(readUsers(), identifier)) {
    throw new AuthError('Этот идентификатор уже используется', 'identifier');
  }
};

const issueSession = async (user: User): Promise<{ user: SessionUser; token: string }> => {
  const sessionUser = toSessionUser(user);
  const token = await signToken({
    sub: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    ownerId: user.ownerId,
    storeIds: sessionUser.storeIds,
  });

  if (canUseStorage()) {
    window.localStorage.setItem(TOKEN_KEY, token);
  }

  cachedSession = sessionUser;
  if (canUseStorage()) {
    window.dispatchEvent(new Event('auth-updated'));
  }

  return { user: sessionUser, token };
};

export const registerOwner = async (input: {
  firstName: string;
  lastName: string;
  identifier: string;
  password: string;
}): Promise<{ user: SessionUser; token: string }> => {
  const { firstName, lastName, identifier } = validateProfileFields(input);
  ensureIdentifierIsFree(identifier);

  const passwordHash = await hashPassword(input.password);
  const newUser: User = {
    id: crypto.randomUUID(),
    firstName,
    lastName,
    passwordHash,
    role: 'owner',
    createdAt: new Date().toISOString(),
    ...(identifier.type === 'email' ? { email: identifier.value } : { phone: identifier.value }),
  };

  writeUsers([...readUsers(), newUser]);

  return issueSession(newUser);
};

export const registerEmployee = async (input: {
  token: string;
  firstName: string;
  lastName: string;
  identifier: string;
  password: string;
}): Promise<{ user: SessionUser; token: string }> => {
  const inviteState = getInviteState(input.token);
  if (!inviteState.invite || inviteState.status !== 'active') {
    const messages: Record<string, string> = {
      used: 'Приглашение уже использовано',
      revoked: 'Приглашение отозвано',
      expired: 'Срок действия приглашения истёк',
      missing: 'Приглашение не найдено',
    };

    throw new AuthError(messages[inviteState.status] ?? 'Приглашение недействительно', 'invite');
  }

  const { firstName, lastName, identifier } = validateProfileFields(input);
  ensureIdentifierIsFree(identifier);

  const passwordHash = await hashPassword(input.password);
  const newUser: User = {
    id: crypto.randomUUID(),
    firstName,
    lastName,
    passwordHash,
    role: 'florist',
    ownerId: inviteState.invite.ownerId,
    storeIds: [],
    ...(inviteState.invite.baseSalary !== undefined
      ? { baseSalary: inviteState.invite.baseSalary }
      : {}),
    createdAt: new Date().toISOString(),
    ...(identifier.type === 'email' ? { email: identifier.value } : { phone: identifier.value }),
  };

  writeUsers([...readUsers(), newUser]);
  consumeInvite(input.token, newUser.id);

  return issueSession(newUser);
};

export const login = async (
  rawIdentifier: string,
  password: string,
): Promise<{ user: SessionUser; token: string }> => {
  const identifier = normalizeIdentifier(rawIdentifier);
  if (!identifier) {
    throw new AuthError('Неверный идентификатор или пароль');
  }

  if (!password) {
    throw new AuthError('Введите пароль', 'password');
  }

  const user = findUserByIdentifier(readUsers(), identifier);
  const isValid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !isValid) {
    throw new AuthError('Неверный идентификатор или пароль');
  }

  return issueSession(user);
};

export const verifySession = async (): Promise<SessionUser | null> => {
  if (!canUseStorage()) return null;

  const token = window.localStorage.getItem(TOKEN_KEY);
  if (!token) {
    cachedSession = null;
    return null;
  }

  const payload = await verifyToken(token);
  if (!payload) {
    removeStorage(TOKEN_KEY);
    cachedSession = null;
    return null;
  }

  const user = readUsers().find((item) => item.id === payload.sub);
  if (!user) {
    removeStorage(TOKEN_KEY);
    cachedSession = null;
    return null;
  }

  const sessionUser = toSessionUser(user);
  cachedSession = sessionUser;

  return sessionUser;
};

export const getCachedSessionUser = (): SessionUser | null => cachedSession;

export const getAuthToken = (): string | null => {
  if (!canUseStorage()) return null;

  return window.localStorage.getItem(TOKEN_KEY);
};

export const logout = (): void => {
  removeStorage(TOKEN_KEY);
  cachedSession = null;

  if (canUseStorage()) {
    window.dispatchEvent(new Event('auth-updated'));
  }
};

export const getUsersSnapshot = (): User[] => readUsers();

export const getUserById = (id: string): User | undefined => {
  return readUsers().find((user) => user.id === id);
};

export const updateUser = (id: string, updates: Partial<User>): User | null => {
  const users = readUsers();
  const current = users.find((user) => user.id === id);
  if (!current) return null;

  const updatedUser: User = { ...current, ...updates };
  writeUsers(users.map((user) => (user.id === id ? updatedUser : user)));

  if (cachedSession?.id === id) {
    cachedSession = toSessionUser(updatedUser);
  }

  return updatedUser;
};

export interface ProfileUpdateInput {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
}

export const updateProfile = async (
  userId: string,
  input: ProfileUpdateInput,
): Promise<{ user: SessionUser; token: string }> => {
  const users = readUsers();
  const current = users.find((user) => user.id === userId);
  if (!current) {
    throw new AuthError('Пользователь не найден');
  }

  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const rawEmail = input.email?.trim() ?? '';
  const rawPhone = input.phone?.trim() ?? '';

  if (!firstName) {
    throw new AuthError('Укажите имя', 'firstName');
  }
  if (!lastName) {
    throw new AuthError('Укажите фамилию', 'lastName');
  }
  if (!rawEmail && !rawPhone) {
    throw new AuthError('Укажите почту или телефон', 'email');
  }

  let email: string | undefined;
  if (rawEmail) {
    const normalizedEmail = rawEmail.toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      throw new AuthError('Введите корректную почту', 'email');
    }
    if (users.some((user) => user.id !== userId && user.email === normalizedEmail)) {
      throw new AuthError('Эта почта уже используется', 'email');
    }
    email = normalizedEmail;
  }

  let phone: string | undefined;
  if (rawPhone) {
    const digits = normalizePhone(rawPhone);
    if (digits.length < MIN_PHONE_DIGITS || digits.length > MAX_PHONE_DIGITS) {
      throw new AuthError('Введите корректный телефон', 'phone');
    }
    if (
      users.some(
        (user) =>
          user.id !== userId && user.phone && normalizePhone(user.phone) === digits,
      )
    ) {
      throw new AuthError('Этот телефон уже используется', 'phone');
    }
    phone = digits;
  }

  const updatedUser: User = { ...current, firstName, lastName, email, phone };
  writeUsers(users.map((user) => (user.id === userId ? updatedUser : user)));

  return issueSession(updatedUser);
};

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const changePassword = async (
  userId: string,
  input: PasswordChangeInput,
): Promise<void> => {
  const users = readUsers();
  const current = users.find((user) => user.id === userId);
  if (!current) {
    throw new AuthError('Пользователь не найден');
  }

  if (!input.currentPassword) {
    throw new AuthError('Введите текущий пароль', 'currentPassword');
  }

  const isCurrentValid = await verifyPassword(input.currentPassword, current.passwordHash);
  if (!isCurrentValid) {
    throw new AuthError('Неверный текущий пароль', 'currentPassword');
  }

  if (!input.newPassword) {
    throw new AuthError('Введите новый пароль', 'newPassword');
  }

  if (input.newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new AuthError(`Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`, 'newPassword');
  }

  if (input.newPassword !== input.confirmPassword) {
    throw new AuthError('Пароли не совпадают', 'confirmPassword');
  }

  const passwordHash = await hashPassword(input.newPassword);
  const updatedUser: User = { ...current, passwordHash };
  writeUsers(users.map((user) => (user.id === userId ? updatedUser : user)));
};

export const subscribeToAuth = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('auth-updated', callback);
  window.addEventListener('users-updated', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('auth-updated', callback);
    window.removeEventListener('users-updated', callback);
  };
};

export const subscribeToUsers = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('users-updated', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('users-updated', callback);
  };
};
