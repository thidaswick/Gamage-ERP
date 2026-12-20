import { roles } from "./data";

const ACCOUNT_KEY = "gamage-erp-account-v1";
const ACCOUNTS_KEY = "gamage-erp-accounts-v1";
const SESSION_KEY = "gamage-erp-session-v1";
export const AUTH_EVENT = "gamage-erp-auth";

export type AccountStatus = "Active" | "Disabled";

export type LocalAccount = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: AccountStatus;
  salt: string;
  passwordHash: string;
};

export type PublicAccount = Omit<LocalAccount, "salt" | "passwordHash">;

const managers = ["Administrator", "Owner / Management"];

function notify() {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

function normalizeAccount(account: Partial<LocalAccount>, index: number): LocalAccount | null {
  if (!account.email || !account.passwordHash || !account.salt) return null;
  return {
    id: account.id || `USR-${String(index + 1).padStart(3, "0")}`,
    name: account.name || account.email,
    email: account.email.trim().toLowerCase(),
    role: account.role && roles.includes(account.role) ? account.role : "Administrator",
    status: account.status === "Disabled" ? "Disabled" : "Active",
    salt: account.salt,
    passwordHash: account.passwordHash,
  };
}

export function readAccounts(): LocalAccount[] {
  try {
    const stored = localStorage.getItem(ACCOUNTS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<LocalAccount>[];
      if (Array.isArray(parsed))
        return parsed
          .map((account, index) => normalizeAccount(account, index))
          .filter((account): account is LocalAccount => account !== null);
    }
    const legacy = localStorage.getItem(ACCOUNT_KEY);
    if (!legacy) return [];
    const account = normalizeAccount(JSON.parse(legacy) as Partial<LocalAccount>, 0);
    if (!account) return [];
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([account]));
    return [account];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: LocalAccount[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  notify();
}

export function listAccounts(): PublicAccount[] {
  return readAccounts().map(({ salt: _salt, passwordHash: _passwordHash, ...account }) => account);
}

export function readSession(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function currentAccount(): LocalAccount | null {
  const session = readSession();
  if (!session) return null;
  const account = readAccounts().find((item) => item.email === session);
  return account && account.status === "Active" ? account : null;
}

export function readAccount(): LocalAccount | null {
  return currentAccount() ?? readAccounts()[0] ?? null;
}

export function isSignedIn() {
  return currentAccount() !== null;
}

export function canManageAccounts(role = currentAccount()?.role ?? "") {
  return managers.includes(role);
}

function requireManager() {
  if (!canManageAccounts()) throw new Error("Only an administrator can manage user accounts.");
}

function startSession(email: string, remember: boolean) {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, email);
  notify();
}

function nextAccountId(accounts: LocalAccount[]) {
  const highest = accounts.reduce((max, account) => {
    const match = /^USR-(\d+)$/.exec(account.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `USR-${String(highest + 1).padStart(3, "0")}`;
}

async function credential(password: string) {
  if (password.length < 6) throw new Error("Password must be at least 6 characters.");
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, passwordHash: await hashPassword(password, salt) };
}

function validRole(role: string) {
  if (!roles.includes(role)) throw new Error("Select a valid role.");
  return role;
}

function activeManagers(accounts: LocalAccount[]) {
  return accounts.filter(
    (account) => account.status === "Active" && managers.includes(account.role),
  );
}

export async function createAccount(input: {
  name: string;
  email: string;
  password: string;
  remember: boolean;
}) {
  if (readAccounts().length)
    throw new Error("An account already exists. Sign in with that account.");
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new Error("Enter your name.");
  const account: LocalAccount = {
    id: "USR-001",
    name,
    email,
    role: "Administrator",
    status: "Active",
    ...(await credential(input.password)),
  };
  writeAccounts([account]);
  startSession(email, input.remember);
  return account;
}

export async function signIn(emailInput: string, password: string, remember: boolean) {
  const accounts = readAccounts();
  if (!accounts.length) throw new Error("Create an account before signing in.");
  const email = emailInput.trim().toLowerCase();
  const account = accounts.find((item) => item.email === email);
  if (!account) throw new Error("Email or password is incorrect.");
  const passwordHash = await hashPassword(password, account.salt);
  if (passwordHash !== account.passwordHash) throw new Error("Email or password is incorrect.");
  if (account.status === "Disabled") throw new Error("This account is disabled.");
  startSession(account.email, remember);
  return account;
}

export async function addUser(input: {
  name: string;
  email: string;
  password: string;
  role: string;
}) {
  requireManager();
  const accounts = readAccounts();
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new Error("Enter a name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (accounts.some((account) => account.email === email))
    throw new Error("An account with this email already exists.");
  const account: LocalAccount = {
    id: nextAccountId(accounts),
    name,
    email,
    role: validRole(input.role),
    status: "Active",
    ...(await credential(input.password)),
  };
  writeAccounts([...accounts, account]);
  return account;
}

export async function updateUser(
  id: string,
  input: { name: string; role: string; status: AccountStatus; password?: string },
) {
  requireManager();
  const accounts = readAccounts();
  const existing = accounts.find((account) => account.id === id);
  if (!existing) throw new Error("User account not found.");
  const name = input.name.trim();
  if (!name) throw new Error("Enter a name.");
  const role = validRole(input.role);
  const updated: LocalAccount = {
    ...existing,
    name,
    role,
    status: input.status,
    ...(input.password ? await credential(input.password) : {}),
  };
  const next = accounts.map((account) => (account.id === id ? updated : account));
  if (!activeManagers(next).length)
    throw new Error("Keep at least one active Administrator or Owner / Management account.");
  writeAccounts(next);
  if (updated.status === "Disabled" && readSession() === updated.email) signOut();
  return updated;
}

export function signOut() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage can be unavailable in restricted browser modes.
  }
  notify();
}
