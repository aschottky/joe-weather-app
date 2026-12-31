// The browser side of accounts (api/_auth.ts): email a 6-digit code, type it in, done.

import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({ plugins: [emailOTPClient()] });

export const useSession = authClient.useSession;

export async function sendCode(email: string) {
  const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
  if (error) throw new Error(error.message ?? 'Couldn’t send the code');
}

export async function signInWithCode(email: string, otp: string) {
  const { error } = await authClient.signIn.emailOtp({ email, otp });
  if (error) throw new Error(error.message ?? 'That code didn’t work');
}

export const signOut = () => authClient.signOut();

/** Deletes the account and everything stored with it (not this device's copy). */
export async function deleteAccount() {
  const { error } = await authClient.deleteUser();
  if (error) {
    throw new Error(error.code === 'SESSION_EXPIRED' ? 'For safety, sign out and back in first, then try again.' : error.message ?? 'Couldn’t delete the account');
  }
  try {
    localStorage.removeItem('joe.sync');
  } catch { /* private mode */ }
}
