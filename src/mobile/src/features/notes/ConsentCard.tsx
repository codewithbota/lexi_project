// LEX-41: consent before the first AI call (NFR-08). Says exactly what is sent and to whom.
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextButton } from '@/components/TextButton';
import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

type Props = {
  saving: boolean;
  onAgree: () => void;
  onDecline: () => void;
};

export function ConsentCard({ saving, onAgree, onDecline }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{en.consent.title}</Text>
      {en.consent.lines.map((line) => (
        <View key={line} style={styles.row}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.line}>{line}</Text>
        </View>
      ))}
      <View style={styles.buttons}>
        <PrimaryButton title={en.consent.agree} onPress={onAgree} loading={saving} />
        <TextButton title={en.consent.decline} onPress={onDecline} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, gap: 10, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', gap: 8 },
  bullet: { fontSize: 16, color: colors.primary, lineHeight: 22 },
  line: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.text },
  buttons: { marginTop: 8, gap: 4 },
});
