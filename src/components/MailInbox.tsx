import { useCallback, useEffect, useState } from 'react';
import { ADMIN_API_URL } from '@/lib/adminApi';

type Status = { read_at?: number | null; replied_at?: number | null };
type Row = Status & { id: string; created: string | number; customer: string; kind: string; sent?: number };
type Detail = Status & { subject: string; text: string; to: string; from: string };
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

export function MailInbox() {
  const [box, setBox] = useState('shop');
  const [pages, setPages] = useState(['']);
  const [filter, setFilter] = useState('All');
  const [list, setList] = useState<{data: Row[]; next: string | null}>();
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
  const [selected, select] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setList(undefined);
    setFailed(false);
    select('');
    async function load() {
      let after = pages[pages.length - 1];
      while (active) {
        const result = await mail('?' + new URLSearchParams({ box, filter, after }));
        if (!active) return;
        if (result.data.length || !result.next || result.next === after) {
          setList(result);
          return;
        }
        after = result.next;
        await new Promise(resolve => setTimeout(resolve, 600));
      }
    }
    load().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [box, pages, filter]);

  return <section className="rounded-xl bg-white text-gray-900 p-4 shadow">
    <div className="flex gap-3 flex-wrap items-center mb-4">
      <h2 className="text-xl font-semibold">Inbox</h2>
      {folders.map(folder => <button key={folder} aria-pressed={box === folder}
        className={'rounded-lg px-3 py-2 ' + (box === folder ? 'bg-gray-900 text-white' : 'bg-gray-100')}
        onClick={() => { setBox(folder); setPages(['']); }}>
        {folder === 'shop' ? 'Shop submissions' : folder}
      </button>)}
      <button onClick={() => setPages([...pages])}>Refresh</button>
    </div>
    <div className="flex gap-2 flex-wrap mb-4" role="group" aria-label="Message status">
      {filters.map(value => <button key={value} aria-pressed={filter === value}
        className={'rounded-full px-3 py-1 text-sm ' + (filter === value ? 'bg-blue-700 text-white' : 'bg-gray-100')}
        onClick={() => { setFilter(value); setPages(['']); }}>{value}</button>)}
    </div>
    <div className="grid lg:grid-cols-3 gap-5">
      <div className="divide-y max-h-[60vh] overflow-auto">
        {failed ? <p role="alert">Unable to load inbox. Check access and refresh.</p> :
          !visible ? 'Loading…' : !visible.length ? 'No matching messages on this page.' : visible.map(row =>
            <button key={row.id} onClick={() => select(row.id)}
              className={'block w-full p-3 text-left break-words ' + (selected === row.id ? 'bg-amber-50' : 'hover:bg-gray-50')}>
              <Badges {...row} />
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
      {selected && <Message key={box + selected} box={box} id={selected} update={update} />}
    </div>
  </section>;
}

function Message({ box, id, update }: { box: string; id: string; update: (id: string, status: Status) => void }) {
  const [detail, setDetail] = useState<Detail>();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const query = '?box=' + encodeURIComponent(box);
  useEffect(() => {
    mail('/' + id + query).then(data => {
      setDetail(data);
      update(id, data);
    }).catch(() => setStatus('Could not load message.'));
  }, [id, query, update]);

  async function reply() {
    setBusy(true);
    setStatus('');
    try {
      const result = await mail('/' + id + '/reply' + query, text);
      update(id, result);
      setDetail(old => old && ({ ...old, ...result }));
      setText('');
      setStatus('Reply accepted by Resend.');
    } catch { setStatus('Could not confirm reply. Check Resend before retrying.'); }
    finally { setBusy(false); }
  }
  if (!detail) return <p>{status || 'Loading…'}</p>;
  return <article className="lg:col-span-2 min-w-0 break-words">
    <h3 className="font-semibold text-lg">{detail.subject}</h3>
    <Badges {...detail} />
    {detail.replied_at && <small>Last reply sent {new Date(detail.replied_at).toLocaleString()}</small>}
    <div className="whitespace-pre-wrap my-4 max-h-80 overflow-auto">{detail.text}</div>
    <label>Reply to {detail.to} from {detail.from}
      <textarea className="block border rounded p-3 w-full my-3" rows={5}
        disabled={busy} maxLength={5000} value={text} onChange={e => setText(e.target.value)} />
    </label>
    <button className="bg-gray-900 text-white px-4 py-2 rounded disabled:opacity-50"
      disabled={busy || !text.trim()} onClick={reply}>{busy ? 'Sending…' : 'Send reply'}</button>
    <p role="status">{status}</p>
  </article>;
}
