const { logError } = require('./utils');

function parseUploadedFilesFromView(values, view) {
  const el = values?.images_block?.images_upload;
  const fromState = el ? (el.files || el.selected_files || []) : [];
  const fromView = view?.files || [];
  const merged = [...(Array.isArray(fromState) ? fromState : []), ...(Array.isArray(fromView) ? fromView : [])];
  const seen = new Set();
  return merged.filter((f) => {
    if (!f?.id || seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });
}

async function resolveSlackUploadedImages(client, fileRefs = []) {
  const images = [];
  for (const ref of fileRefs) {
    try {
      const res = await client.files.info({ file: ref.id });
      const file = res.file;
      if (!file) continue;
      images.push({
        id: file.id,
        name: file.name || ref.name || 'image',
        permalink: file.permalink || '',
        mimetype: file.mimetype || '',
      });
    } catch (error) {
      logError(`files.info(${ref.id})`, error);
    }
  }
  return images;
}

function formatImagesForSlack(images = []) {
  const list = Array.isArray(images)
    ? images
  : (() => {
      try {
        return JSON.parse(images || '[]');
      } catch {
        return [];
      }
    })();
  if (!list.length) return '';
  return list
    .map((img) => {
      const label = img.name || 'Image';
      return img.permalink ? `<${img.permalink}|${label}>` : label;
    })
    .join(' · ');
}

module.exports = {
  parseUploadedFilesFromView,
  resolveSlackUploadedImages,
  formatImagesForSlack,
};