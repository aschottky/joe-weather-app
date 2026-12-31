// Accounts: Better Auth on Neon Postgres, signing in with a 6-digit code sent by email.
// A code rather than a magic link because an installed iPhone app (PWA) keeps its own
// cookies: a link opened from Mail would sign in Safari, not the app.

import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { Resend } from 'resend';
import { pool } from './_db.js';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.EMAIL_FROM ?? 'Joe Weather <joe@joeweather.app>';

async function sendCode(email: string, otp: string) {
  if (!resend) {
    // Local dev without an email service: print the code instead. Never on Vercel.
    if (process.env.VERCEL) throw new Error('Email sending is not configured');
    console.info(`[auth] sign-in code for ${email}: ${otp}`);
    return;
  }
  const { error } = await resend.emails.send({
    from: FROM,
    to: email,
    subject: `${otp} is your Joe Weather code`,
    text: `Your Joe Weather sign-in code is ${otp}\n\nIt works for 10 minutes. If you didn't ask for it, ignore this email.`,
    html: `
      <div style="font-family: -apple-system, 'Segoe UI', sans-serif; max-width: 440px; margin: 0 auto; color: #12201b;">
        <p style="font-size: 16px;">Here's your Joe Weather sign-in code:</p>
        <p style="font-size: 34px; font-weight: 800; letter-spacing: 6px; margin: 18px 0;">${otp}</p>
        <p style="font-size: 14px; color: #5b6670;">It works for 10 minutes. If you didn't ask for it, ignore this email.</p>
      </div>`,
  });
  if (error) throw new Error(error.message);
}

const local = !process.env.VERCEL;
// Our addresses: the real domain, the original vercel.app aliases (still in use; setups are
// saved per address), preview deploys, and the dev server. Any other host is refused.
const HOSTS = [
  'joeweather.app',
  'joeweather.vercel.app',
  'joe-weather.vercel.app',
  'joe-weather-*-aschottkys-projects.vercel.app',
  ...(local ? ['localhost:5195', 'localhost:5173'] : []),
];

export const auth = betterAuth({
  database: pool,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: { allowedHosts: HOSTS, fallback: 'https://joeweather.app', protocol: local ? 'http' : 'https' },
  trustedOrigins: HOSTS.map((h) => `${local && h.startsWith('localhost') ? 'http' : 'https'}://${h}`),
  user: {
    // Settings → "Delete my account". Rows that hang off the user (sessions, app_state) cascade.
    // Needs a sign-in from the last day (Better Auth's default freshAge).
    deleteUser: { enabled: true },
    additionalFields: {
      // free | pro. Set by billing later, never by the client.
      plan: { type: 'string', defaultValue: 'free', input: false },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 },
  rateLimit: {
    enabled: true,
    storage: 'database',
    customRules: {
      '/email-otp/send-verification-otp': { window: 600, max: 5 },
      '/sign-in/email-otp': { window: 600, max: 10 },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      sendVerificationOTP: ({ email, otp }) => sendCode(email, otp),
    }),
  ],
});
