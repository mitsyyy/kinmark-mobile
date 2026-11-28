import { Dog } from 'lucide-react-native';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { FontFamilies, Palette } from '@/constants/theme';

interface PetPhotoFrameProps {
  photoData: string;
  petName: string;
  showCropMarks?: boolean;
  style?: ViewStyle;
  children?: React.ReactNode;
}

export function PetPhotoFrame({
  photoData,
  petName,
  showCropMarks = true,
  style,
  children,
}: PetPhotoFrameProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const hasError = failedUri !== null && failedUri === photoData;
  const showImage = Boolean(photoData && photoData.trim().length > 0 && !hasError);

  return (
    <View style={[styles.frame, style]}>
      {showImage ? (
        <Image
          source={{ uri: photoData }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setFailedUri(photoData)}
          accessibilityLabel={`${petName} photo`}
        />
      ) : (
        <View style={styles.fallback}>
          <View style={styles.medallion}>
            <Dog size={34} color={Palette.ink} strokeWidth={1.75} />
          </View>
          <Text style={styles.fallbackCaption}>NO PHOTO ON FILE</Text>
          <Text style={styles.fallbackName} numberOfLines={1}>
            {petName || 'Dog Profile'}
          </Text>
        </View>
      )}

      {showCropMarks && (
        <>
          <View pointerEvents="none" style={[styles.cropMark, styles.cropTopLeft]} />
          <View pointerEvents="none" style={[styles.cropMark, styles.cropTopRight]} />
          <View pointerEvents="none" style={[styles.cropMark, styles.cropBottomLeft]} />
          <View pointerEvents="none" style={[styles.cropMark, styles.cropBottomRight]} />
        </>
      )}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: Palette.recessed,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 6,
  },
  medallion: {
    width: 64,
    height: 64,
    borderRadius: 999,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  fallbackCaption: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.inkMuted,
  },
  fallbackName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    color: Palette.ink,
  },
  cropMark: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderColor: Palette.surface,
  },
  cropTopLeft: {
    top: 10,
    left: 10,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cropTopRight: {
    top: 10,
    right: 10,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cropBottomLeft: {
    bottom: 10,
    left: 10,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cropBottomRight: {
    bottom: 10,
    right: 10,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
});
