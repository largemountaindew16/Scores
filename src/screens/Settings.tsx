import { useState, type ReactNode } from 'react';
import { COMPETITIONS } from '../../shared/competitions';
import { PageTitle, Segmented } from '../components/Controls';
import { DownloadIcon } from '../components/Icons';
import { clockTime, cx } from '../lib/format';
import { setInstallPrompt, setPrefs, useHealth, useInstallPrompt, usePrefs, type ThemePref } from '../lib/store';

function Group({ title, children, footer }: { title: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="px-1 mb-2.5 text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
      <div className="card overflow-hidden">{children}</div>
      {footer && <p className="px-1 mt-2 text-[13px] leading-[18px] text-muted">{footer}</p>}
    </section>
  );
}

function Row({ label, value, children }: { label: ReactNode; value?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 min-h-12 py-2.5 border-t border-sep first:border-0">
      <span className="flex-1 text-[15px]">{label}</span>
      {value && <span className="text-[15px] text-muted text-right">{value}</span>}
      {children}
    </div>
  );
}

export function SettingsScreen() {
  const prefs = usePrefs();
  const health = useHealth();
  const install = useInstallPrompt();
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);

  const clearData = async () => {
    try {
      if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k);
    } catch {
      /* ignore */
    }
    setCleared(true);
    window.setTimeout(() => location.reload(), 600);
  };

  return (
    <main className="max-w-[640px] mx-auto px-4 pb-nav safe-top">
      <PageTitle>Settings</PageTitle>

      <Group title="Appearance">
        <div className="p-3">
          <Segmented<ThemePref>
            label="Appearance"
            value={prefs.theme}
            onChange={(theme) => setPrefs({ theme })}
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
              { value: 'system', label: 'Automatic' },
            ]}
          />
        </div>
      </Group>

      <Group title="Live data" footer="Live games refresh every 20 seconds. Other fixtures refresh every few minutes, and nothing refreshes while the app is in the background. Kick-off times are UK time.">
        {COMPETITIONS.map((c) => {
          const h = health.blocks[c.id];
          const state = !h ? 'unknown' : !h.ok ? 'down' : h.stale ? 'stale' : 'ok';
          return (
            <Row key={c.id} label={c.name}>
              <span className={cx('flex items-center gap-2 text-[14px]', state === 'ok' ? 'text-muted' : state === 'unknown' ? 'text-faint' : 'text-warn')}>
                <span className={cx('w-2 h-2 rounded-full', state === 'ok' ? 'bg-live' : state === 'unknown' ? 'bg-faint' : 'bg-warn')} />
                {state === 'ok' ? `Connected${h?.at ? `, ${clockTime(h.at)}` : ''}` : state === 'stale' ? 'Not responding' : state === 'down' ? 'Unavailable' : 'Not checked yet'}
              </span>
            </Row>
          );
        })}
        <Row label="Source" value={health.source === 'fixtures' ? 'Test fixtures' : 'ESPN'} />
      </Group>

      {install && (
        <Group title="App">
          <button
            className="press w-full flex items-center gap-3 px-4 h-12 text-[15px] font-medium"
            onClick={async () => {
              await install.prompt();
              await install.userChoice.catch(() => null);
              setInstallPrompt(null);
            }}
          >
            <DownloadIcon className="w-5 h-5" />
            Install Scores on this device
          </button>
        </Group>
      )}

      <Group title="Storage" footer="Clearing saved data removes offline scores and logos. Your favourites and appearance are kept.">
        <button className="press w-full text-left px-4 h-12 text-[15px]" onClick={clearData} disabled={cleared}>
          {cleared ? 'Cleared. Reloading…' : 'Clear saved data'}
        </button>
        {prefs.favourites.length > 0 && (
          <button
            className="press w-full text-left px-4 h-12 text-[15px] text-danger border-t border-sep"
            onClick={() => {
              if (!confirmClear) return setConfirmClear(true);
              setPrefs({ favourites: [] });
              setConfirmClear(false);
            }}
            onBlur={() => setConfirmClear(false)}
          >
            {confirmClear ? `Tap again to remove ${prefs.favourites.length} favourite${prefs.favourites.length > 1 ? 's' : ''}` : 'Remove all favourites'}
          </button>
        )}
      </Group>

      <p className="mt-10 text-center text-[12px] leading-[18px] text-faint">
        Scores 1.0
        <br />
        Scores, statistics and logos from ESPN.
        <br />
        Not affiliated with ESPN or any league.
      </p>
    </main>
  );
}
