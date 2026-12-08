import { useFonts } from "expo-font";
import { ADLaMDisplay_400Regular } from "@expo-google-fonts/adlam-display/400Regular";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Poppins_700Bold } from "@expo-google-fonts/poppins/700Bold";
import { Poppins_800ExtraBold } from "@expo-google-fonts/poppins/800ExtraBold";

/**
 * Loads only the five brand font files (per-weight imports keep the APK small).
 * Returns true once ready; on failure the app still runs on system fallbacks.
 */
export function useBrandFonts(): boolean {
  const [loaded, error] = useFonts({
    ADLaMDisplay_400Regular,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
  });
  return loaded || Boolean(error);
}
