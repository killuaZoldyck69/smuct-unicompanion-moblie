import React, { useEffect, useState } from "react";
import { Image, ImageStyle } from "expo-image";
import { StyleProp, Text, TextStyle, View, ViewStyle } from "react-native";

interface StreamAvatarProps {
  imageUri?: string | null;
  name?: string | null;
  imageStyle: StyleProp<ImageStyle>;
  placeholderStyle: StyleProp<ViewStyle>;
  textStyle: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

export const StreamAvatar = React.memo(function StreamAvatar({
  imageUri,
  name,
  imageStyle,
  placeholderStyle,
  textStyle,
  accessibilityLabel,
}: StreamAvatarProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [imageUri]);

  const trimmedUri = typeof imageUri === "string" ? imageUri.trim() : "";
  const initial = name?.trim()?.[0]?.toUpperCase() || "?";

  if (trimmedUri && !hasError) {
    return (
      <Image
        source={{ uri: trimmedUri }}
        style={imageStyle}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={150}
        onError={() => setHasError(true)}
        accessibilityLabel={accessibilityLabel || `${name || "User"} avatar`}
      />
    );
  }

  return (
    <View
      style={placeholderStyle}
      accessibilityLabel={accessibilityLabel || `${name || "User"} avatar`}
    >
      <Text style={textStyle}>{initial}</Text>
    </View>
  );
});
