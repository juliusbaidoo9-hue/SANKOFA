import AsyncStorage from "@react-native-async-storage/async-storage";
import { createCardCache } from "./card-cache";

/** App-wide offline card cache backed by AsyncStorage. */
export const cardCache = createCardCache(AsyncStorage);
