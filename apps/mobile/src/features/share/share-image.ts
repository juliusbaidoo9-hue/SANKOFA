import type { RefObject } from "react";
import { Platform, Share } from "react-native";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import type { CardHandle } from "./MilestoneCard";

/**
 * Share a rendered view as a PNG through the system share sheet (WhatsApp,
 * Instagram, Status…). Falls back to sharing the caption as text where image
 * sharing is not available, such as on web.
 */
export async function shareViewAsImage(
  ref: RefObject<CardHandle | null>,
  caption: string,
): Promise<void> {
  if (Platform.OS !== "web" && ref.current && (await Sharing.isAvailableAsync())) {
    try {
      const uri = await captureRef(ref, { format: "png", quality: 1, result: "tmpfile" });
      await Sharing.shareAsync(uri, {
        mimeType: "image/png",
        UTI: "public.png",
        dialogTitle: "Share your Sankofa milestone",
      });
      return;
    } catch {
      // Fall through to text sharing.
    }
  }
  await Share.share({ message: caption });
}
