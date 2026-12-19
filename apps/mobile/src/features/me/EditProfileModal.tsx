import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ImageSourcePropType } from "react-native";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

export interface EditableProfile {
  name: string;
  handle: string;
  industry: string;
  city: string;
  bio: string;
  worlds: string[];
  level: string;
  avatar: ImageSourcePropType;
  avatarUri?: string;
}

const INDUSTRIES = [
  "Retail",
  "Food & Hospitality",
  "Services",
  "Manufacturing",
  "Agriculture",
  "Tech",
  "Other",
];

const AVAILABLE_WORLDS = ["Business", "Finance"];

interface EditProfileModalProps {
  profile: EditableProfile;
  onCancel: () => void;
  onSave: (updated: EditableProfile) => void;
}

export function EditProfileModal({ profile, onCancel, onSave }: EditProfileModalProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [industry, setIndustry] = useState(profile.industry);
  const [city, setCity] = useState(profile.city);
  const [bio, setBio] = useState(profile.bio);
  const [worlds, setWorlds] = useState<string[]>(profile.worlds);
  const [avatarUri, setAvatarUri] = useState<string | undefined>(profile.avatarUri);

  const canSave = name.trim().length > 0 && worlds.length > 0;

  async function handlePickPhoto() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch {
      // Ignore picker dismissal/errors
    }
  }

  function toggleWorld(world: string) {
    setWorlds((prev) => {
      if (prev.includes(world)) {
        return prev.length > 1 ? prev.filter((w) => w !== world) : prev;
      }
      return [...prev, world];
    });
  }

  function handleSave() {
    if (!canSave) return;
    const cleanHandle = handle.trim().startsWith("@")
      ? handle.trim()
      : `@${handle.trim() || "member"}`;
    onSave({
      ...profile,
      name: name.trim(),
      handle: cleanHandle,
      industry,
      city: city.trim() || profile.city,
      bio: bio.trim(),
      worlds,
      avatarUri,
      avatar: avatarUri ? { uri: avatarUri } : profile.avatar,
    });
  }

  const inputThemeStyle = {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    color: palette.textPrimary,
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[
        styles.root,
        {
          backgroundColor: palette.canvas,
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View style={[styles.topBar, { borderBottomColor: palette.border }]}>
        <Pressable onPress={onCancel} style={styles.headerAction}>
          <Text style={[styles.cancelText, { color: palette.textMuted }]}>Cancel</Text>
        </Pressable>

        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>Edit profile</Text>

        <Pressable
          disabled={!canSave}
          onPress={handleSave}
          style={[styles.headerAction, !canSave && styles.disabled]}
        >
          <Text style={[styles.saveText, { color: palette.coralText }]}>Save</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => void handlePickPhoto()} style={styles.avatarSection}>
          <Image
            source={avatarUri ? { uri: avatarUri } : profile.avatar}
            style={[styles.avatar, { backgroundColor: palette.surface }]}
          />
          <Text style={[styles.avatarHint, { color: palette.coralText, fontWeight: "600" }]}>
            Change profile photo
          </Text>
        </Pressable>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textMuted }]}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={palette.textMuted}
            style={[styles.input, inputThemeStyle]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textMuted }]}>Handle</Text>
          <TextInput
            value={handle}
            onChangeText={setHandle}
            autoCapitalize="none"
            placeholder="@handle"
            placeholderTextColor={palette.textMuted}
            style={[styles.input, inputThemeStyle]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textMuted }]}>City / Town</Text>
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder="Accra, Kumasi, Lagos..."
            placeholderTextColor={palette.textMuted}
            style={[styles.input, inputThemeStyle]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textMuted }]}>Bio</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="Tell others what you're building"
            placeholderTextColor={palette.textMuted}
            multiline
            maxLength={140}
            style={[styles.input, styles.bioInput, inputThemeStyle]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textMuted }]}>Industry</Text>
          <View style={styles.chipsWrap}>
            {INDUSTRIES.map((item) => {
              const selected = item === industry;
              return (
                <Pressable
                  key={item}
                  onPress={() => setIndustry(item)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? palette.ctaBg : palette.surface,
                      borderColor: selected ? palette.ctaBg : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? palette.ctaText : palette.textSecondary },
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textMuted }]}>My Worlds</Text>
          <View style={styles.chipsWrap}>
            {AVAILABLE_WORLDS.map((world) => {
              const selected = worlds.includes(world);
              return (
                <Pressable
                  key={world}
                  onPress={() => toggleWorld(world)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? palette.ctaBg : palette.surface,
                      borderColor: selected ? palette.ctaBg : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? palette.ctaText : palette.textSecondary },
                    ]}
                  >
                    {world}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerAction: {
    minWidth: 64,
    minHeight: 40,
    justifyContent: "center",
  },
  cancelText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
  },
  headerTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "700",
  },
  saveText: {
    textAlign: "right",
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.4,
  },
  scrollContent: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 18,
  },
  avatarSection: {
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  avatarHint: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  input: {
    minHeight: 46,
    borderRadius: sankofaTheme.radius.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
  },
  bioInput: {
    minHeight: 86,
    textAlignVertical: "top",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: sankofaTheme.radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "600",
  },
});
