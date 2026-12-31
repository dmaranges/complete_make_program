export const maxProgramLinks = 20;
export const maxProgramLinkLength = 4096;

const imageExtension = /\.(?:avif|bmp|gif|ico|jpe?g|png|svg|webp)$/i;

export const parseProgramLinkUrl = (value) => {
  const text = value.trim();
  if (text.length > maxProgramLinkLength || !/^https?:\/\//i.test(text)) return null;
  try {
    const url = new URL(text);
    return !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
};

export const isInvalidProgramLink = ({ url }) => Boolean(url.trim()) && !parseProgramLinkUrl(url);

export const programLinksForSave = (links) => links
  .map(({ url, type }) => ({ url: url.trim(), type }))
  .filter(({ url }) => url);

export const isProgramImageLink = (url, type) => type === "image" || imageExtension.test(url.pathname);
