// LEX-30: shows one reader part. Every word is a tappable element (decision of 22 December:
// the same behaviour on Android and iOS, no WebView).
import { memo, useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors } from '@/constants/colors';

import { READER_COLORS } from './reader-config';
import type { Range } from './selection';
import { tokenize, type Token } from './tokenize';

type Props = {
  text: string; // the whole lesson text
  from: number; // part start
  to: number; // part end
  selected: (Range & { isPhrase: boolean })[];
  pending: Range | null;
  onTapWord: (wordIndex: number, words: Token[]) => void;
};

function ReaderTextBase({ text, from, to, selected, pending, onTapWord }: Props) {
  const tokens = useMemo(() => tokenize(text, from, to), [text, from, to]);
  const words = useMemo(() => tokens.filter((t) => t.isWord), [tokens]);

  let wordIndex = -1;
  return (
    <Text style={styles.text} selectable={false}>
      {tokens.map((token) => {
        // Gaps (spaces, punctuation) are coloured too when they are inside a selected phrase
        const inside = selected.find((r) => token.start >= r.start && token.end <= r.end);
        const background = inside
          ? inside.isPhrase
            ? READER_COLORS.phrase
            : READER_COLORS.word
          : pending && token.start >= pending.start && token.end <= pending.end
            ? READER_COLORS.pending
            : undefined;

        if (!token.isWord) {
          return (
            <Text key={token.start} style={background ? { backgroundColor: background } : undefined}>
              {token.text}
            </Text>
          );
        }

        wordIndex += 1;
        const index = wordIndex;
        return (
          <Text
            key={token.start}
            onPress={() => onTapWord(index, words)}
            style={background ? { backgroundColor: background } : undefined}
            suppressHighlighting
          >
            {token.text}
          </Text>
        );
      })}
    </Text>
  );
}

export const ReaderText = memo(ReaderTextBase);

const styles = StyleSheet.create({
  text: { fontSize: 18, lineHeight: 30, color: colors.text },
});
