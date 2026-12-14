import type { ReactNode } from 'react';

import '../../../../src/app/globals.css';
import '../../../../src/app/product.css';
import '../../../../src/app/sports-workspace.css';
import '../../../../src/modules/talent/ui/talent.css';

export const metadata = { title: 'TryoutFlow rankings fixture' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto min-h-dvh min-w-0 max-w-5xl overflow-x-clip p-4">{children}</main>
      </body>
    </html>
  );
}
