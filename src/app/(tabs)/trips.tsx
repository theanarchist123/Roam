import { router } from 'expo-router';

import { Copy, Page, StateMessage } from '@/ui/base';

export default function Trips() {
  return (
    <Page tabs>
      <Copy kind="display" accessibilityRole="header">Trips</Copy>
      <StateMessage icon="calendar-outline" title="No trips yet" message="Save stays you love while you plan your next trip." action="Explore stays" onAction={() => router.navigate('/home')} />
    </Page>
  );
}
