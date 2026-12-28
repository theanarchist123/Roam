import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { matchingPolicyQuotes, type QuotedPolicy } from '@/domain/policy';
import type { Stay } from '@/domain/stays';
import { useAccount } from '@/state/account';
import { capture } from '@/state/analytics';
import { requestApi } from '@/state/api';
import { withDeadline } from '@/state/deadline';
import { color, layout, radius, space } from '@/theme';
import { Button, Chip, Copy, RoundButton, common } from '@/ui/base';

const examples = ['Can I bring a dog?', 'What time is check-in?', 'Can I cancel?'];

export function Sheet({ title, onClose, children }: PropsWithChildren<{ title: string; onClose(): void }>) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss dialog" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View accessibilityViewIsModal style={styles.sheet}>
          <View style={common.spread}><Copy kind="title" accessibilityRole="header" style={common.grow}>{title}</Copy><RoundButton icon="close" label="Close" onPress={onClose} /></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function PolicySheet({ stay, sample, onClose, onSupport }: { stay: Pick<Stay, 'id' | 'title' | 'policies'>; sample: boolean; onClose(): void; onSupport(): void }) {
  const { getToken } = useAccount();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<QuotedPolicy[] | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [related, setRelated] = useState<QuotedPolicy[]>([]);
  const inflight = useRef<AbortController>(null);
  useEffect(() => () => inflight.current?.abort(), []);

  async function ask(value: string) {
    const text = value.trim();
    if (!text) return;
    Keyboard.dismiss();
    inflight.current?.abort();
    const controller = new AbortController();
    inflight.current = controller;
    setQuestion(value);
    setAnswer(null);
    setRelated([]);
    setError('');
    setPending(true);

    const mode = sample ? 'sample' : 'live';
    capture('policy_question_submitted', { mode });
    try {
      let quotes: QuotedPolicy[];
      if (sample) {
        quotes = matchingPolicyQuotes(stay, text);
      } else {
        const token = await getToken();
        if (!token) throw new Error('Your session has expired. Sign in again to ask about policies.');
        const result = await withDeadline(requestApi<{ answer: QuotedPolicy[] }>('policy', token, {
          method: 'POST', body: JSON.stringify({ id: stay.id, question: text }), signal: controller.signal,
        }), 35000, 'The policy search took too long. Try again or open Help & support.');
        quotes = result.answer;
      }
      if (!controller.signal.aborted) {
        setAnswer(quotes);
        capture('policy_answered', { mode, has_answer: quotes.length > 0 });
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof Error ? failure.message : 'Roam could not read the policy. Try again.');
        if (!sample) setRelated(matchingPolicyQuotes(stay, text));
      }
    } finally {
      if (!controller.signal.aborted) {
        setPending(false);
        controller.abort();
      }
    }
  }

  return (
    <Sheet title="Ask about policies" onClose={onClose}>
      <Copy tint={color.muted}>{stay.title}{sample ? ' · Sample policies' : ''}</Copy>
      <TextInput value={question} onChangeText={setQuestion} placeholder="What would you like to know?"
        placeholderTextColor={color.muted} maxLength={400} accessibilityLabel="Policy question" returnKeyType="search"
        onSubmitEditing={() => void ask(question)} style={[common.input, styles.field]} />
      <Button label="Ask Roam" right="arrow-forward" busy={pending} disabled={!question.trim()} onPress={() => void ask(question)} />
      {pending && <Copy accessibilityLiveRegion="polite">Looking for a published policy…</Copy>}
      {error ? <Copy tint={color.danger} accessibilityLiveRegion="polite">{error}</Copy> : null}
      {related.length > 0 && <Copy kind="bold">Related published policies</Copy>}
      {(answer ?? related).map((item) => (
        <View key={item.id} style={styles.quote}>
          <Copy kind="bold">{item.title}</Copy>
          <Copy selectable>{item.text}</Copy>
          {item.url ? <Pressable accessibilityRole="link" onPress={() => {
            const url = item.url;
            if (url) void Linking.openURL(url).catch(() => setError('Could not open this source.'));
          }}><Copy kind="caption" tint={color.purple}>{item.source}</Copy></Pressable>
            : <Copy kind="caption" tint={color.muted}>Source · {item.source}</Copy>}
        </View>
      ))}
      {answer?.length === 0 && <Copy accessibilityLiveRegion="polite">No published policy answers that question.</Copy>}
      {(error || answer?.length === 0) && <Button label="Help & support" secondary onPress={onSupport} />}
      <View style={common.wrap}>{examples.map((item) => <Chip key={item} selected={false} label={item} onPress={() => void ask(item)} />)}</View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: color.shade },
  sheet: { width: '100%', maxWidth: layout.maxWidth, maxHeight: '86%', backgroundColor: color.white, padding: space.edge, paddingBottom: space.xl, gap: space.md, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  body: { gap: space.md, paddingBottom: space.sm },
  field: { minHeight: 49, paddingHorizontal: space.md, borderRadius: radius.input, backgroundColor: color.surface },
  quote: { gap: space.xs, backgroundColor: color.lavenderLight, padding: space.lg, borderRadius: radius.input },
});
