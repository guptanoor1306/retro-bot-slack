const { logError } = require('./utils');

function parseUploadedFilesFromView(values) {
  const el = values?.images_block?.images_upload;
  if (!el) return [];
  const files = el.files || el.selected_files || [];
  return (Array.isArray(files) ? files : []).filter((f) => f?.id);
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