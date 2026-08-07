// Ensures @repo/env/server's schema validation succeeds when unit tests
// import modules that transitively pull in `backendEnv` (e.g. database/provider.ts),
// without requiring a real .env or touching development secrets.
const testDefaults: Record<string, string> = {
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
  DATABASE_SSL: 'false',
  NODE_ENV: 'test',
  BETTER_AUTH_URL: 'http://localhost:3004',
  BETTER_AUTH_SECRET: 'test-secret',
  S3_ENDPOINT: 'http://localhost:9000',
  S3_ACCESS_KEY: 'test',
  S3_SECRET_KEY: 'test',
  S3_BUCKET: 'avatars',
};

for (const [key, value] of Object.entries(testDefaults)) {
  if (!process.env[key]) {
    process.env[key] = value;
  }
}
