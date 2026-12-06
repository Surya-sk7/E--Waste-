import { DEMO_USERS } from '../data/mockData';
import { AuthSession, LoginCredentials, RegisterPayload, User, UserRole } from '../types';
import { getInitials } from '../utils/formatters';
import { storageService } from './storageService';

const SESSION_KEY = 'auth_session';
const USERS_KEY = 'registered_users';

function buildSession(user: User): AuthSession {
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();
  return {
    user,
    token: `mock-jwt-${user.role}-${Date.now()}`,
    expiresAt,
  };
}

/**
 * Frontend authentication service designed behind an async contract
 * so a real backend API client can replace localStorage seamlessly later.
 */
export const authService = {
  getSession(): AuthSession | null {
    return storageService.get<AuthSession | null>(SESSION_KEY, null);
  },

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const emailNormalized = credentials.email.trim().toLowerCase();
    const registeredUsers = storageService.get<User[]>(USERS_KEY, []);

    const matchedRegistered = registeredUsers.find(
      (u) => u.email.toLowerCase() === emailNormalized
    );
    if (matchedRegistered) {
      const session = buildSession(matchedRegistered);
      storageService.set(SESSION_KEY, session);
      return session;
    }

    const demoMatch = Object.values(DEMO_USERS).find(
      (u) => u.email.toLowerCase() === emailNormalized
    );
    if (demoMatch) {
      const session = buildSession(demoMatch);
      storageService.set(SESSION_KEY, session);
      return session;
    }

    // Fallback: allow signing in with any valid email using selected or individual role
    const selectedRole: UserRole = credentials.role ?? 'individual';
    const baseDemo = DEMO_USERS[selectedRole];
    const customUser: User = {
      ...baseDemo,
      id: `usr-${Date.now()}`,
      email: credentials.email.trim(),
      name: credentials.email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      avatarInitials: getInitials(credentials.email.split('@')[0]),
    };

    const session = buildSession(customUser);
    storageService.set(SESSION_KEY, session);
    return session;
  },

  async loginAsDemoRole(role: UserRole): Promise<AuthSession> {
    const user = DEMO_USERS[role];
    const session = buildSession(user);
    storageService.set(SESSION_KEY, session);
    return session;
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const registeredUsers = storageService.get<User[]>(USERS_KEY, []);
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      organization: payload.organization?.trim() || undefined,
      phone: payload.phone?.trim() || undefined,
      location: payload.location.trim() || 'San Francisco, CA',
      status: 'active',
      verified: payload.role === 'individual',
      ecoPoints: 150,
      avatarInitials: getInitials(payload.name),
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    storageService.set(USERS_KEY, [...registeredUsers, newUser]);
    const session = buildSession(newUser);
    storageService.set(SESSION_KEY, session);
    return session;
  },

  async updateProfile(updates: Partial<User>): Promise<User | null> {
    const session = this.getSession();
    if (!session) return null;
    const updatedUser: User = {
      ...session.user,
      ...updates,
      avatarInitials: updates.name ? getInitials(updates.name) : session.user.avatarInitials,
    };
    storageService.set(SESSION_KEY, { ...session, user: updatedUser });
    return updatedUser;
  },

  async requestPasswordReset(email: string): Promise<{ sent: boolean; email: string }> {
    return { sent: true, email };
  },

  async verifyOtp(code: string): Promise<{ verified: boolean }> {
    return { verified: code.trim().length === 6 };
  },

  async logout(): Promise<void> {
    storageService.remove(SESSION_KEY);
  },
};
