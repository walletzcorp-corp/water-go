import { Linking, Platform } from "react-native";

export interface DestinoNavegacao {
  latitude?: number | null;
  longitude?: number | null;
  enderecoTexto: string;
}

function destinoParam(destino: DestinoNavegacao): string {
  if (destino.latitude != null && destino.longitude != null) {
    return `${destino.latitude},${destino.longitude}`;
  }
  return encodeURIComponent(destino.enderecoTexto);
}

export async function abrirGoogleMaps(destino: DestinoNavegacao): Promise<void> {
  const param = destinoParam(destino);
  const url =
    Platform.OS === "ios"
      ? `maps://app?daddr=${param}&dirflg=d`
      : `google.navigation:q=${param}&mode=d`;
  const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${param}&travelmode=driving`;

  const supported = await Linking.canOpenURL(url);
  await Linking.openURL(supported ? url : webUrl);
}

export async function abrirWaze(destino: DestinoNavegacao): Promise<void> {
  const param = destinoParam(destino);
  const url = `waze://?q=${param}&navigate=yes`;
  const webUrl = `https://waze.com/ul?q=${param}&navigate=yes`;

  const supported = await Linking.canOpenURL(url);
  await Linking.openURL(supported ? url : webUrl);
}
