import { useState } from 'react';
import { ADMIN_API_URL } from '@/lib/adminApi';

type Item = { id: number; name: string; quantity: number; price: number; slug?: string };
export type PendingOrder = { id: string; customer: string; created: number; items: Item[] };
export type Order = { status: 'pending' | 'confirmed' | 'cancelled'; items: Item[] };

export function OrderActions({ id, order, onChange }: {
  id: string; order: Order; onChange: (order: Order) => void;
}) {
  const [prices, setPrices] = useState<Record<number,string>>(() =>
    Object.fromEntries(order.items.map(item => [item.id, String(item.price)])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = order.status === 'pending';
  const amounts = Object.fromEntries(order.items.map(item => [item.id, pending ? Number(prices[item.id]) : item.price]));
  const total = order.items.reduce((sum,item) => sum + item.quantity * amounts[item.id], 0);
  const valid = Object.values(amounts).every(value => Number.isSafeInteger(value) && value > 0);

  async function decide(status: 'confirmed' | 'cancelled') {
    const question = status === 'confirmed' ? 'Confirm sale for ' + total + ' MKD?' : 'Cancel this order and release all reserved items?';
    if (!window.confirm(question + ' The customer will be notified by email.')) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(ADMIN_API_URL + '/api/admin/orders/' + id, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + localStorage.getItem('adminToken'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, prices: amounts })
      });
      if (response.status === 409) {
        setError('Order already closed. Refresh the inbox to see the latest status.');
        return;
      }
      if (!response.ok) throw new Error();
      onChange(await response.json());
    } catch { setError('Unable to verify the change. Refresh the inbox before retrying.'); }
    finally { setBusy(false); }
  }

  return <section className="my-4 rounded-xl border p-4 space-y-3">
    <strong className={pending ? 'text-amber-800' : order.status === 'confirmed' ? 'text-green-800' : 'text-gray-600'}>
      {pending ? 'Pending · Stock reserved' : order.status === 'confirmed' ? 'Sale confirmed' : 'Order cancelled'}
    </strong>
    {order.items.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
      <div>{item.name} × {item.quantity}
        {item.slug && <a href={'/product/' + encodeURIComponent(item.slug)} target="_blank" rel="noopener noreferrer"
          className="block text-sm text-blue-700 underline">View Product</a>}
      </div>
      {pending ? <label className="text-sm">MKD per unit
        <input type="number" min={1} step={1} disabled={busy} value={prices[item.id]}
          onChange={e => setPrices({ ...prices, [item.id]: e.target.value })}
          className="ml-2 w-28 bg-white border rounded p-2" /></label> : <span>{item.price} MKD each</span>}
    </div>)}
    <div className="font-semibold">Total {total.toLocaleString()} MKD</div>
    {pending && <div className="flex flex-wrap gap-2">
      <button disabled={busy || !valid} onClick={() => decide('confirmed')}
        className="bg-emerald-700 text-white rounded-lg px-4 py-2 disabled:opacity-50">Confirm Sale</button>
      <button disabled={busy} onClick={() => decide('cancelled')}
        className="border border-red-700 text-red-700 rounded-lg px-4 py-2 disabled:opacity-50">Cancel Order</button>
    </div>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </section>;
}
