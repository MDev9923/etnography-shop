import { useCallback, useEffect, useState } from 'react';
import { ADMIN_API_URL } from '@/lib/adminApi';
import { OrderActions, type Order } from './OrderActions';

type Status = { read_at?: number | null; replied_at?: number | null };
type Row = Status & { id: string; created: string | number; customer: string; kind: string; sent?: number; order_status?: string };
type Detail = Status & { subject: string; text: string; to: string; from: string; invalidRecipient?: boolean; order?: Order };
const filters = ['All', 'Unread', 'Read', 'Not replied', 'Replied'];
function Badges({ read_at, replied_at }: Status) {
  return <span className="flex gap-2 my-1 text-xs font-medium">
    <span className={read_at ? 'text-gray-500' : 'text-blue-700'}>{read_at ? 'Read' : '● Unread'}</span>
    <span className={replied_at ? 'text-emerald-700' : 'text-amber-800'}>{replied_at ? 'Replied' : 'Not replied'}</span>
  </span>;
}
const folders = ['shop', 'orders@etnography.com', 'contact@etnography.com'];

async function mail(path: string, text?: string) {
  const response = await fetch(ADMIN_API_URL + '/api/admin/mail' + path, {
    cache: 'no-store',
    method: text ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('adminToken'),
      ...(text && { 'Content-Type': 'application/json' })
    },
    body: text ? JSON.stringify({ text }) : undefined
  });
  if (!response.ok) throw new Error();
  return response.json();
}

export function MailInbox({ initialOrder, onChange }: { initialOrder: string; onChange: () => void }) {
  const [box, setBox] = useState('shop');
  const [pages, setPages] = useState(['']);
  const [filter, setFilter] = useState('All');
  const [list, setList] = useState<{data: Row[]; next: string | null; cursor: string}>();
  const update = useCallback((id: string, { read_at, replied_at }: Status) => {
    setList(old => old && ({ ...old, data: old.data.map(row =>
      row.id === id ? { ...row, read_at, replied_at: replied_at || row.replied_at } : row) }));
  }, []);
  const visible = list?.data.filter(row => {
    if (filter === 'Read') return !!row.read_at;
    if (filter === 'Unread') return !row.read_at;
    if (filter === 'Replied') return !!row.replied_at;
    if (filter === 'Not replied') return !row.replied_at;
    return true;
  });
  const [selected, select] = useState(initialOrder);
  const [revision, setRevision] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setList(undefined);
    setFailed(false);
    async function load() {
      let after = pages[pages.length - 1];
      while (active) {
        const result = await mail('?' + new URLSearchParams({ box, filter, after }));
        if (!active) return;
        if (result.data.length || !result.next || result.next === after) {
          setList({ ...result, cursor: after });
          return;
        }
        after = result.next;
        await new Promise(resolve => setTimeout(resolve, 600));
      }
    }
    load().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [box, pages, filter]);

  const cursor = list?.cursor;
  useEffect(() => {
    if (cursor === undefined) return;
    let active = true;
    let loading = false;
    const refresh = async () => {
      if (document.hidden || loading) return;
      loading = true;
      try {
        const result = await mail('?' + new URLSearchParams({ box, filter, after: cursor }));
        if (!active) return;
        setList(previous => {
          if (!previous || previous.cursor !== cursor) return previous;
          const data = result.data.map((row: Row) => {
            const old = previous.data.find(item => item.id === row.id);
            return { ...row, read_at: row.read_at || old?.read_at,
              replied_at: Math.max(row.replied_at || 0, old?.replied_at || 0) || null };
          });
          return { ...result, cursor, data };
        });
      } catch {
        // Keep the existing list and draft during a transient network failure.
      } finally { loading = false; }
    };
    const timer = setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [box, filter, cursor]);

  return <section className="rounded-xl bg-white text-gray-900 p-4 shadow">
    <div className="flex gap-3 flex-wrap items-center mb-4">
      <h2 className="text-xl font-semibold">Inbox</h2>
      {folders.map(folder => <button key={folder} aria-pressed={box === folder}
        className={'rounded-lg px-3 py-2 ' + (box === folder ? 'bg-gray-900 text-white' : 'bg-gray-100')}
        onClick={() => { select(''); setBox(folder); setPages(['']); }}>
        {folder === 'shop' ? 'Shop submissions' : folder}
      </button>)}
      <button onClick={() => { setPages([...pages]); setRevision(value => value + 1); }}>Refresh</button>
    </div>
    <div className="flex gap-2 flex-wrap mb-4" role="group" aria-label="Message status">
      {filters.map(value => <button key={value} aria-pressed={filter === value}
        className={'rounded-full px-3 py-1 text-sm ' + (filter === value ? 'bg-blue-700 text-white' : 'bg-gray-100')}
        onClick={() => { select(''); setFilter(value); setPages(['']); }}>{value}</button>)}
    </div>
    <div className="grid lg:grid-cols-3 gap-5">
      <div className="divide-y max-h-[60vh] overflow-auto">
        {failed ? <p role="alert">Unable to load inbox. Check access and refresh.</p> :
          !visible ? 'Loading…' : !visible.length ? 'No matching messages on this page.' : visible.map(row =>
            <button key={row.id} onClick={() => select(row.id)}
              className={'block w-full p-3 text-left break-words ' + (selected === row.id ? 'bg-amber-50' : 'hover:bg-gray-50')}>
              <Badges {...row} />
              {row.order_status && <div className="text-xs uppercase tracking-wide text-gray-600">Order · {row.order_status}</div>}
              <span className={row.read_at ? 'font-medium' : 'font-bold'}>{row.kind} {box === 'shop' && '#' + row.id.slice(0,8)}</span>
              <div>{row.customer}</div>
              <small>{new Date(row.created).toLocaleString()}</small>
              {box === 'shop' && row.sent !== (row.kind === 'order' ? 3 : 1) &&
                <div className="text-amber-800 text-sm">Email pending</div>}
            </button>)}
        <div className="flex justify-between py-3">
          {pages.length > 1 && <button onClick={() => setPages(pages.slice(0,-1))}>Newer</button>}
          {list?.next && <button onClick={() => list.next && setPages([...pages, list.next])}>Older</button>}
        </div>
      </div>
      {selected && <Message key={box + selected + revision} box={box} id={selected} update={update} onChange={() => {
        setPages([...pages]);
        onChange();
      }} />}
    </div>
  </section>;
}

function Message({ box, id, update, onChange }: { box: string; id: string; update: (id: string, status: Status) => void; onChange: () => void }) {
  const [detail, setDetail] = useState<Detail>();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [unsynced, setUnsynced] = useState(false);
  const [delivery, setDelivery] = useState('');
  const [check, setCheck] = useState(0);
  const query = '?box=' + encodeURIComponent(box);
  useEffect(() => {
    let active = true;
    mail('/' + id + query).then(data => {
      if (!active) return;
      setUnsynced(!data.read_at);
      const opened = { ...data, read_at: data.read_at || Date.now() };
      setDetail(opened);
      update(id, opened);
    }).catch(() => setStatus('Could not load message.'));
    return () => { active = false; };
  }, [id, query, update]);

  useEffect(() => {
    if (!detail?.replied_at) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    async function refresh() {
      try {
        const { event } = await mail('/' + id + '/delivery' + query);
        if (!active) return;
        setDelivery(event);
        if (['sent', 'queued', 'delivery_delayed'].includes(event) && ++attempts < 5)
          timer = setTimeout(refresh, 15000);
      } catch { if (active) setDelivery('unavailable'); }
    }
    setDelivery('checking');
    timer = setTimeout(refresh, 1200);
    return () => { active = false; clearTimeout(timer); };
  }, [id, query, detail?.replied_at, check]);

  async function reply() {
    setBusy(true);
    setStatus('');
    try {
      const result = await mail('/' + id + '/reply' + query, text);
      setUnsynced(!result.replied_at);
      const sent = { read_at: result.read_at || detail?.read_at, replied_at: result.replied_at || Date.now() };
      update(id, sent);
      setDetail(old => old && ({ ...old, ...sent }));
      setText('');
      setStatus('Reply accepted by Resend.');
    } catch { setStatus('Could not confirm reply. Check Resend before retrying.'); }
    finally { setBusy(false); }
  }
  if (!detail) return <p>{status || 'Loading…'}</p>;
  const invalid = detail.invalidRecipient || /@gmail\.comy$/i.test(detail.to);
  return <article className="lg:col-span-2 min-w-0 break-words">
    <h3 className="font-semibold text-lg">{detail.subject}</h3>
    <Badges {...detail} />
    {detail.order && <OrderActions id={id} order={detail.order} onChange={order => {
      setDetail(old => old && ({ ...old, order }));
      onChange();
    }} />}
    {unsynced && <p role="alert" className="text-amber-800">Status shown locally. The API did not confirm saving it. Check the backend deployment.</p>}
    {detail.replied_at && <small>Last reply sent {new Date(detail.replied_at).toLocaleString()}</small>}
    {delivery && <p role="status" className={['bounced','failed','suppressed'].includes(delivery) ? 'text-red-700' : 'text-gray-700'}>
      Last reply delivery: {delivery.replace(/_/g, ' ')}
      <button className="ml-2 underline" onClick={() => setCheck(n => n + 1)}>Check again</button>
    </p>}
    <div className="whitespace-pre-wrap my-4 max-h-80 overflow-auto">{detail.text}</div>
    {invalid && <p role="alert" className="text-red-700">Invalid reply address. Confirm the customer's email before sending.</p>}
    <label>Reply to {detail.to} from {detail.from}
      <textarea className="block border rounded p-3 w-full my-3" rows={5}
        disabled={busy} maxLength={5000} value={text} onChange={e => setText(e.target.value)} />
    </label>
    <button className="bg-gray-900 text-white px-4 py-2 rounded disabled:opacity-50"
      disabled={busy || invalid || !text.trim()} onClick={reply}>{busy ? 'Sending…' : 'Send reply'}</button>
    <p role="status">{status}</p>
  </article>;
}
