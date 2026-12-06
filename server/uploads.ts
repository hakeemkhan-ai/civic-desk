import sharp from 'sharp';

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function hasSupportedSignature(bytes: Buffer) {
  return (
    bytes.subarray(0, jpegSignature.length).equals(jpegSignature) ||
    bytes.subarray(0, pngSignature.length).equals(pngSignature) ||
    (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP')
  );
}

export async function preparePhoto(bytes: Buffer): Promise<Buffer> {
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error('Photo too large');
  if (!hasSupportedSignature(bytes)) throw new Error('Unsupported photo format');
  const instance = sharp(bytes, { limitInputPixels: 20_000_000, animated: false });
  const metadata = await instance.metadata();
  if (!['jpeg', 'png', 'webp'].includes(metadata.format ?? ''))
    throw new Error('Unsupported photo format');
  // Re-encoding strips EXIF (including GPS), rejects malformed data and bounds decoded output.
  return instance
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toBuffer();
}
