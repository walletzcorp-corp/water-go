import { useState } from "react";
import * as Location from "expo-location";

export function useCurrentLocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function getCurrentLocation(): Promise<{ latitude: number; longitude: number; endereco: Location.LocationGeocodedAddress | null } | null> {
    setError(null);
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Permissão de localização negada.");
        return null;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      let endereco: Location.LocationGeocodedAddress | null = null;
      try {
        const results = await Location.reverseGeocodeAsync({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        endereco = results[0] ?? null;
      } catch {
        // geocodificação reversa é apenas um atalho de preenchimento; falha
        // não deve impedir o uso das coordenadas obtidas
      }
      return { latitude: position.coords.latitude, longitude: position.coords.longitude, endereco };
    } catch {
      setError("Não foi possível obter sua localização atual.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { getCurrentLocation, loading, error };
}
