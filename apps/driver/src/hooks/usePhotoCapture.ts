import { useState } from "react";
import * as ImagePicker from "expo-image-picker";

export function usePhotoCapture() {
  const [error, setError] = useState<string | null>(null);

  async function capture(): Promise<string | null> {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Permissão de câmera negada. Ative-a nas configurações do dispositivo.");
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    return result.assets[0].uri;
  }

  return { capture, error };
}
