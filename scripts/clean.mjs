// Remove artefatos de build de forma multiplataforma (Windows, macOS e Linux).
import { rmSync } from 'node:fs';

for (const alvo of ['dist', 'server.js']) {
  rmSync(alvo, { recursive: true, force: true });
}
console.log('Pastas de build removidas.');
