// Serves the built app with test fixtures instead of live ESPN data (works on Windows, macOS and Linux).
process.env.ESPN_FIXTURES_DIR = 'test/fixtures';
await import('../dist/server.js');
