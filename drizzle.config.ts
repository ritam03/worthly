import { defineConfig } from 'drizzle-kit';

// Phone database migrations. After changing src/db/schema.ts run `npm run db:generate`
// and commit the new files in src/db/migrations (DATA_MODEL.md section 10).
export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
});
