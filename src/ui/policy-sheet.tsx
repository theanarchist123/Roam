import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { sampleAnswer, type QuotedPolicy } from '@/domain/policy';
import type { Stay } from '@/domain/stays';
import { color, radius, space } from '@/theme';
import { Button, Chip, Copy, RoundButton, common } from '@/ui/base';

const examples = ['Can I bring a dog?', 'What time is check-in?', 'Can I cancel?'];

export function Sheet({ title, onClose, children }: React.PropsWithChildren<{ title: string; onClose(): void }>) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss dialog" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View accessibilityViewIsModal style={styles.sheet}>
          <View style={common.spread}><Copy kind="title" accessibilityRole="header">{title}</Copy><RoundButton icon="close" label="Close" onPress={onClose} /></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function PolicySheet({ stay, sample, onClose, onSupport }: { stay: Stay; sample: boolean; onClose(): void; onSupport(): void }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<QuotedPolicy[] | null>(null);
  const [error, setError] = useState('');

  function ask(value: string) {
    if (!value.trim()) return;
    setQuestion(value);
    if (!sample) {
      setError('Policy questions are temporarily unavailable. You can still read this stay’s published policies.');
      return;
    }
    setAnswer(sampleAnswer(stay, value));
  }

  return (
    <Sheet title="Ask about policies" onClose={onClose}>
      <Copy tint={color.muted}>{stay.title}{sample ? ' · Sample policies' : ''}</Copy>
      <TextInput value={question} onChangeText={setQuestion} placeholder="What would you like to know?"
        placeholderTextColor={color.muted} maxLength={400} accessibilityLabel="Policy question" returnKeyType="search"
        onSubmitEditing={() => ask(question)} style={[common.input, styles.field]} />
      <Button label="Ask Roam" right="arrow-forward" disabled={!question.trim()} onPress={() => ask(question)} />
      <View style={common.wrap}>{examples.map((item) => <Chip key={item} selected={false} label={item} onPress={() => ask(item)} />)}</View>
      {error ? <Copy tint={color.danger} accessibilityLiveRegion="polite">{error}</Copy> : null}
      {answer?.map((item) => (
        <View key={item.id} style={styles.quote}>
          <Copy kind="bold">{item.title}</Copy>
          <Copy selectable>{item.text}</Copy>
          {item.url ? <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(item.url!).catch(() => setError('Could not open this source.'))}><Copy kind="caption" tint={color.purple}>{item.source}</Copy></Pressable>
            : <Copy kind="caption" tint={color.muted}>Source · {item.source}</Copy>}
        </View>
      ))}
      {answer?.length === 0 && <Copy accessibilityLiveRegion="polite">No published policy answers that question.</Copy>}
      {(error || answer?.length === 0) && <Button label="Help & support" secondary onPress={onSupport} />}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: color.shade },
  sheet: { width: '100%', maxWidth: 492, maxHeight: '86%', backgroundColor: color.white, padding: space.edge, paddingBottom: space.xl, gap: space.md, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  body: { gap: space.md, paddingBottom: space.sm },
  field: { minHeight: 49, paddingHorizontal: space.md, borderRadius: radius.input, backgroundColor: color.surface },
  quote: { gap: space.xs, backgroundColor: color.lavenderLight, padding: space.lg, borderRadius: radius.input },
});
