import React from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";

interface HashtagTextProps {
  text: string;
  style?: StyleProp<TextStyle>;
  hashtagColor?: string;
  onPressHashtag?: (hashtag: string) => void;
}

const HASHTAG_SPLIT_REGEX = /(#[a-zA-Z0-9_]+)/g;
const HASHTAG_TOKEN_REGEX = /^#[a-zA-Z0-9_]+$/;

export function HashtagText({
  text,
  style,
  hashtagColor = "#FF8B7F",
  onPressHashtag,
}: HashtagTextProps) {
  const parts = text.split(HASHTAG_SPLIT_REGEX);

  return (
    <Text style={style}>
      {parts.map((part, idx) => {
        if (HASHTAG_TOKEN_REGEX.test(part)) {
          return (
            <Text
              key={`${part}-${idx}`}
              onPress={onPressHashtag ? () => onPressHashtag(part) : undefined}
              style={{ color: hashtagColor, fontWeight: "700" }}
            >
              {part}
            </Text>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </Text>
  );
}
