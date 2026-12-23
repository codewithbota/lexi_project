// LEX-94: green "+" button and the Add material menu (Figma screen 3).
// Tap "+" → the screen dims, two options appear above the button, "+" turns into "×".
// Replaces the separate Add material screen from LEX-36; PDF upload stays grey ("Coming soon").
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MenuItem } from '@/components/MenuItem';
import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

export function AddMaterialMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  function openPasteText() {
    setOpen(false);
    router.push('/paste-text');
  }

  return (
    <>
      {open ? (
        <Pressable style={styles.overlay} onPress={() => setOpen(false)} accessibilityLabel={en.addMaterial.close}>
          <View style={styles.menu}>
            <MenuItem
              icon="📄"
              title={en.addMaterial.uploadPdf}
              hint={en.addMaterial.uploadPdfHint}
              disabled
              badge={en.addMaterial.comingSoon}
            />
            <MenuItem icon="📋" title={en.addMaterial.pasteText} hint={en.addMaterial.pasteTextHint} onPress={openPasteText} />
          </View>
        </Pressable>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? en.addMaterial.close : en.addMaterial.title}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
      >
        <Text style={styles.fabText}>{open ? '×' : '+'}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 16,
    paddingBottom: 88, // room for the button
  },
  menu: { width: 280, gap: 10 },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  pressed: { opacity: 0.8 },
  fabText: { color: '#fff', fontSize: 32, lineHeight: 36, fontWeight: '400' },
});
