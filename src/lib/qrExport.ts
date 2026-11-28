import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export interface QrSvgRef {
  toDataURL: (callback: (data: string) => void) => void;
}

function getBase64FromQrRef(qrRef: QrSvgRef): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      qrRef.toDataURL((data: string) => {
        if (!data || typeof data !== 'string') {
          reject(new Error('QR generator returned empty image data.'));
          return;
        }
        const cleaned = data.replace(/^data:image\/png;base64,/, '').replace(/\s+/g, '');
        if (!cleaned) {
          reject(new Error('QR generator returned invalid PNG data.'));
          return;
        }
        resolve(cleaned);
      });
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Failed to capture QR code image.'));
    }
  });
}

function sanitizeFileSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'pet';
}

/**
 * Exports a dark-mode-safe PNG (white background + quiet zone rendered inside QRCode)
 * and opens the native share/save sheet via expo-file-system + expo-sharing.
 */
export async function shareQrTagPng(
  qrRef: QrSvgRef | null,
  petName: string,
  petId: string
): Promise<{ ok: boolean; message: string }> {
  if (!qrRef) {
    return { ok: false, message: 'QR code is still rendering. Please try again in a moment.' };
  }

  try {
    const base64Png = await getBase64FromQrRef(qrRef);
    const filename = `kinmark-tag-${sanitizeFileSlug(petName)}-${petId.slice(0, 8)}.png`;

    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        const link = document.createElement('a');
        link.href = `data:image/png;base64,${base64Png}`;
        link.download = filename;
        link.click();
        return { ok: true, message: `Downloaded ${filename}.` };
      }
      return { ok: false, message: 'Download is not available in this browser context.' };
    }

    const file = new File(Paths.cache, filename);
    file.create({ overwrite: true });
    await file.write(base64Png, { encoding: 'base64' });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return {
        ok: false,
        message: 'Native sharing is not available on this device.',
      };
    }

    await Sharing.shareAsync(file.uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle: `Share ${petName}'s Kinmark QR Tag`,
    });

    return { ok: true, message: `Ready to save or print ${petName}'s QR tag.` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Unable to export QR tag PNG.',
    };
  }
}
