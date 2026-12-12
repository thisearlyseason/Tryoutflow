import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Playwright replaces a worker after a failed comparison. Keep the synthetic
// owner's login available to the next worker for this run only.
export default async function setupVisualSession() {
  const directory = await mkdtemp(join(tmpdir(), 'tryoutflow-visual-session-'));
  process.env.TRYOUTFLOW_VISUAL_SESSION_FILE = join(directory, 'cookies.json');
  return async () => {
    await rm(directory, { recursive: true, force: true });
    delete process.env.TRYOUTFLOW_VISUAL_SESSION_FILE;
  };
}
