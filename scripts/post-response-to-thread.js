/**
 * Re-post a saved response into its retro Slack thread (if sheet row exists but thread missed).
 *
 * Usage: node scripts/post-response-to-thread.js <retro_id> <role>
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const { WebClient } = require('@slack/web-api');
const { initSheets, getRetroById, getResponseByRole } = require('../src/sheets');
const { buildResponseThreadMessage } = require('../src/messages');
const {
  slackThreadTsForPost,
  normalizeSlackChannelId,
  getRetroChannelId,
  logInfo,
  logError,
} = require('../src/utils');

async function main() {
  const [retroId, role] = process.argv.slice(2);
  if (!retroId || !role) {
    console.error('Usage: node scripts/post-response-to-thread.js <retro_id> <role>');
    process.exit(1);
  }
  if (!process.env.SLACK_BOT_TOKEN) process.exit(1);

  await initSheets();
  const client = new WebClient(process.env.SLACK_BOT_TOKEN);
  const retro = await getRetroById(retroId);
  const response = await getResponseByRole(retroId, role);
  if (!retro || !response) {
    console.error('Retro or response not found');
    process.exit(1);
  }

  const channelId = normalizeSlackChannelId(retro.channel_id) || normalizeSlackChannelId(getRetroChannelId(retro));
  const threadTs = slackThreadTsForPost(retro.thread_ts);
  const payload = buildResponseThreadMessage(role, response, retro);

  await client.chat.postMessage({
    channel: channelId,
    thread_ts: threadTs,
    text: payload.text,
    blocks: payload.blocks,
  });
  logInfo('Posted response to thread', { retro_id: retroId, role, channelId, threadTs });
}

main().catch((e) => {
  logError('post-response-to-thread', e);
  process.exit(1);
});