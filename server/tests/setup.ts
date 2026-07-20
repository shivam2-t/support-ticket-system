import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '../.env') });
config({ path: resolve(process.cwd(), '.env') });

process.env.DATABASE_URL = 'file:./prisma/test.db';
process.env.CLIENT_URL ??= 'http://localhost:5173';
process.env.PORT ??= '5000';
process.env.NODE_ENV = 'test';

import { execSync } from 'node:child_process';

execSync('npx prisma db push --skip-generate', {
  cwd: process.cwd(),
  stdio: 'pipe',
  env: process.env,
});
