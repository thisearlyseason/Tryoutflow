import type { ReactNode } from 'react';

import '../../../../src/app/globals.css';
import '../../../../src/app/product.css';
import '../../../../src/app/sports-workspace.css';

export default function FixtureLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
