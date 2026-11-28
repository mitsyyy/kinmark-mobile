import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const MAX_PHOTO_DATA_CHARS = 450_000;
const JPEG_DATA_URI_PREFIX = 'data:image/jpeg;base64,';

export type PhotoPipelineResult =
  | {
      status: 'success';
      photoData: string;
      sizeKb: number;
    }
  | {
      status: 'canceled';
    }
  | {
      status: 'error';
      message: string;
    };

/**
 * Mandatory Firestore-safe JPEG compression pipeline.
 * Pass 1: width 600, JPEG compress 0.55.
 * Pass 2 (if > 450,000 chars): width 450, JPEG compress 0.40.
 * Rejects cleanly if still over the 450,000-character guard so Firestore's 1 MiB limit is never breached.
 */
export async function compressImageToDataUri(sourceUri: string): Promise<PhotoPipelineResult> {
  try {
    const primary = await manipulateAsync(
      sourceUri,
      [{ resize: { width: 600 } }],
      {
        compress: 0.55,
        format: SaveFormat.JPEG,
        base64: true,
      }
    );

    if (!primary.base64) {
      return {
        status: 'error',
        message: 'Could not encode photo to base64. Please try another photo.',
      };
    }

    let dataUri = `${JPEG_DATA_URI_PREFIX}${primary.base64}`;

    if (dataUri.length > MAX_PHOTO_DATA_CHARS) {
      const secondary = await manipulateAsync(
        sourceUri,
        [{ resize: { width: 450 } }],
        {
          compress: 0.4,
          format: SaveFormat.JPEG,
          base64: true,
        }
      );

      if (!secondary.base64) {
        return {
          status: 'error',
          message: 'Could not compress photo sufficiently. Please select a different image.',
        };
      }

      dataUri = `${JPEG_DATA_URI_PREFIX}${secondary.base64}`;
    }

    if (dataUri.length > MAX_PHOTO_DATA_CHARS) {
      return {
        status: 'error',
        message:
          'This photo exceeds the 450 KB tag limit even after compression. Please pick a simpler or cropped image.',
      };
    }

    return {
      status: 'success',
      photoData: dataUri,
      sizeKb: Math.round(dataUri.length / 1024),
    };
  } catch {
    return {
      status: 'error',
      message: 'Failed to process the selected photo. Please try again.',
    };
  }
}

export async function pickDogPhoto(source: 'library' | 'camera'): Promise<PhotoPipelineResult> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        return {
          status: 'error',
          message: 'Camera permission is required to capture a dog photo.',
        };
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return { status: 'canceled' };
      }

      return compressImageToDataUri(result.assets[0].uri);
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return {
        status: 'error',
        message: 'Photo library permission is required to select a dog photo.',
      };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.9,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return { status: 'canceled' };
    }

    return compressImageToDataUri(result.assets[0].uri);
  } catch {
    return {
      status: 'error',
      message: 'Could not open image picker on this device.',
    };
  }
}
