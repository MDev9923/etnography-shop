import { useRef, useState } from 'react';

const api = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003').replace(/\/+$/, '');

export function useSubmission(path: 'orders' | 'contact', language: string) {
  const last = useRef({ payload: '', id: '' });
  const busy = useRef(false);
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const mk = language === 'mk';

  async function submit(data: object) {
    if (busy.current) return;
    if ('email' in data && /@gmail\.comy$/i.test(String(data.email).trim())) {
      setError(mk ? 'Проверете ја адресата. Дали мислевте на @gmail.com наместо @gmail.comy?' :
        'Check your address. Did you mean @gmail.com instead of @gmail.comy?');
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setError('');
    try {
      const payload = JSON.stringify({ ...data, language });
      if (payload !== last.current.payload) last.current = { payload, id: crypto.randomUUID() };
      const { id } = last.current;
      const response = await fetch(api + '/api/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, language, id }), signal: AbortSignal.timeout(25000)
      });
      if (response.status === 409) {
        setError(mk ? 'Проверете ги цените и достапноста во кошничката.' : 'Check cart prices and availability before retrying.');
        return;
      }
      if (response.status === 429) {
        setError(mk ? 'Обидете се за една минута.' : 'Please try again in a minute.');
        return;
      }
      if (!response.ok || (await response.json()).id !== id) throw new Error();
      last.current = { payload: '', id: '' };
      return id;
    } catch {
      setError(mk ? 'Нема потврда. Обидете се повторно.' : 'Could not confirm submission. Please try again.');
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }
  return { submit, error, isSubmitting };
}
