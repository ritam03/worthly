import { useEffect, useState } from 'react';
import { Button } from 'react-native-paper';

import { RESEND_COOLDOWN_SECONDS } from '@/domain/auth';

type Props = {
  onResend: () => Promise<boolean>;
  /** Start counting down immediately (a code was just sent). */
  startCoolingDown?: boolean;
};

/** "Resend code" that waits 30 seconds between sends (UX_FLOWS 4.9). */
export function ResendButton({ onResend, startCoolingDown = true }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(startCoolingDown ? RESEND_COOLDOWN_SECONDS : 0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const waiting = secondsLeft > 0;
  return (
    <Button
      mode="text"
      disabled={waiting || sending}
      loading={sending}
      onPress={async () => {
        setSending(true);
        const sent = await onResend();
        setSending(false);
        if (sent) setSecondsLeft(RESEND_COOLDOWN_SECONDS);
      }}
    >
      {waiting ? `Resend code in ${secondsLeft}s` : 'Resend code'}
    </Button>
  );
}
