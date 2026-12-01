/**
 * Close open/scheduled retros triggered before a calendar date (IST).
 * "Triggered" = retro was opened (opened_at), or still scheduled with release before cutoff.
 *
 * Usage:
 *   node scripts/close-retros-before.js              # default 2026-12-01
 *   node scripts/close-retros-before.js 2026-12-01
 *   node scripts/close-retros-before.js --dry-run
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const { initSheets, getAllRetros, updateRetro } = require('../src/sheets');
const { logInfo, logError } = require('../src/utils');

function parseArgs(argv) {
  const dryRun = argv.includes('--dry-run');
  const dateArg = argv.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
  return { dryRun, cutoff: dateArg || '2026-12-01' };
}

function dateKey(iso) {
  return String(iso || '').trim().slice(0, 10);
}

function shouldClose(retro, cutoff) {
  if (retro.status === 'complete' || retro.status === 'closed') return false;

  if (retro.status === 'open') {
    const opened = dateKey(retro.opened_at);
    return opened && opened < cutoff;
  }

  if (retro.status === 'scheduled') {
    const release = dateKey(retro.release_date);
    return release && release < cutoff;
  }

  return false;
}

async function main() {
  const { dryRun, cutoff } = parseArgs(process.argv.slice(2));
  await initSheets();
  const retros = await getAllRetros();
  const targets = retros.filter((r) => shouldClose(r, cutoff));

  logInfo('Close retros before', { cutoff, dryRun, count: targets.length });
  for (const retro of targets) {
    const label = `${retro.retro_id} · ${retro.video_name} · ${retro.status} · opened=${dateKey(retro.opened_at) || '—'} · release=${dateKey(retro.release_date)}`;
    if (dryRun) {
      console.log(`[dry-run] would close: ${label}`);
      continue;
    }
    try {
      await updateRetro(retro.retro_id, { status: 'closed' });
      console.log(`closed: ${label}`);
    } catch (error) {
      logError(`close ${retro.retro_id}`, error);
    }
  }
}

main().catch((error) => {
  logError('close-retros-before', error);
  process.exit(1);
});