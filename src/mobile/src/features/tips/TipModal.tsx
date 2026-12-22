// LEX-93: small window with a title, a few short lines and a "Got it" button.
import { Modal, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/PrimaryButton';
import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

import type { TipId } from './tips-store';

type Props = {
  tipId: TipId;
  visible: boolean;
  onClose: () => void;
};

export function TipModal({ tipId, visible, onClose }: Props) {
  const tip = en.tips[tipId];
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title}>{tip.title}</Text>
          {tip.lines.map((line) => (
            <View key={line} style={styles.row}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.line}>{line}</Text>
            </View>
          ))}
          <View style={styles.button}>
            <PrimaryButton title={en.tips.gotIt} onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(17, 24, 39, 0.5)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, gap: 10 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 4 },
  row: { flexDirection: 'row', gap: 8 },
  bullet: { fontSize: 16, color: colors.primary, lineHeight: 22 },
  line: { flex: 1, fontSize: 16, color: colors.text, lineHeight: 22 },
  button: { marginTop: 10 },
});
