import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { isEmail, signIn, takeFailedAuthReturn } from '../../services/authService';

export type LoginStep = 'form' | 'sent' | 'fail';
type Focus = { target: 'input' | 'result' | null; n: number };

/** Magic-link form state: validate, send, then "sent" or "fail". Moves focus to the result or back to the field. */
export function useLoginForm() {
  const [email, setEmail] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [step, setStep] = useState<LoginStep>('form');
  const [expired] = useState(takeFailedAuthReturn);
  const [focus, setFocusState] = useState<Focus>({ target: null, n: 0 });
  // A new object each time, so asking for the same target twice still moves focus.
  const setFocus = (target: Focus['target']) => setFocusState((f) => ({ target, n: f.n + 1 }));
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  const send = useMutation({
    mutationFn: signIn,
    onSuccess: (outcome) => {
      setStep(outcome === 'sent' ? 'sent' : 'fail');
      setFocus(outcome === 'sent' ? 'result' : 'input');
    },
  });

  useEffect(() => {
    (focus.target === 'result' ? resultRef : focus.target === 'input' ? inputRef : null)?.current?.focus();
  }, [focus]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim();
    setEmail(value);
    const bad = !isEmail(value);
    setInvalid(bad);
    if (bad) setFocus('input');
    else send.mutate(value);
  };

  return {
    email, invalid, step, expired, inputRef, resultRef, busy: send.isPending,
    setEmail: (value: string) => setEmail(value),
    submit,
    resend: () => send.mutate(email),
    useOther: () => { setStep('form'); setFocus('input'); },
  };
}
