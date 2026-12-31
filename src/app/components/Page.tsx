import type { ReactNode } from 'react';
import { Footer, TopBar } from './bits.js';

/** Standard page frame for everything except the home hero: top bar, content, legal footer. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="wrap">
      <TopBar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
