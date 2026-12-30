import { readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * ESPN's public site API. It needs no key, covers all six competitions in the brief
 * (fixtures, live scores, box scores, line-ups, standings, logos) and has no published
 * rate limit. It is undocumented and unofficial, so every response is parsed defensively.
 */
export const SITE = 'https://site.api.espn.com/apis/site/v2/sports';
export const STANDINGS = 'https://site.api.espn.com/apis/v2/sports';

export class UpstreamError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

/** Test-only: when set, responses are read from JSON files instead of the network. */
const FIXTURES = process.env.ESPN_FIXTURES_DIR;
export const source: 'espn' | 'fixtures' = FIXTURES ? 'fixtures' : 'espn';

export const fixtureName = (url: string) => url.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]+/g, '_') + '.json';

const TIMEOUT_MS = Number(process.env.UPSTREAM_TIMEOUT_MS ?? 8000);

export async function espnGet(url: string): Promise<any> {
  if (FIXTURES) {
    try {
      return JSON.parse(await readFile(path.join(FIXTURES, fixtureName(url)), 'utf8'));
    } catch {
      throw new UpstreamError('ESPN is not responding', 503);
    }
  }
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (ScoresPWA)' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new UpstreamError('ESPN is not responding');
  }
  if (!res.ok) throw new UpstreamError(`ESPN returned an error (${res.status})`, res.status);
  try {
    return await res.json();
  } catch {
    throw new UpstreamError('ESPN sent a response that could not be read');
  }
}
