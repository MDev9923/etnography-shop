import { useEffect, useState } from 'react';
import { ADMIN_API_URL } from '@/lib/adminApi';

type Row = { id: string; created: string | number; customer: string; kind: string; sent?: number };
type Detail = { subject: string; text: string; to: string; from: string };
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
  const [list, setList] = useState<{data: Row[]; has_more: boolean}>();
  const [selected, select] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setList(undefined);
    setFailed(false);
    select('');
    mail('?' + new URLSearchParams({ box, after: pages[pages.length - 1] }))
      .then(data => { if (active) setList(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [box, pages]);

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
    <div className="grid lg:grid-cols-3 gap-5">
      <div className="divide-y max-h-[60vh] overflow-auto">
        {failed ? <p role="alert">Unable to load inbox. Check access and refresh.</p> :
          !list ? 'Loading…' : !list.data.length ? 'No messages yet.' : list.data.map(row =>
            <button key={row.id} onClick={() => select(row.id)}
              className={'block w-full p-3 text-left break-words ' + (selected === row.id ? 'bg-amber-50' : 'hover:bg-gray-50')}>
              <strong>{row.kind} {box === 'shop' && '#' + row.id.slice(0,8)}</strong>
              <div>{row.customer}</div>
              <small>{new Date(row.created).toLocaleString()}</small>
              {box === 'shop' && row.sent !== (row.kind === 'order' ? 3 : 1) &&
                <div className="text-amber-800 text-sm">Email pending</div>}
            </button>)}
        <div className="flex justify-between py-3">
          {pages.length > 1 && <button onClick={() => setPages(pages.slice(0,-1))}>Newer</button>}
          {list?.has_more && <button onClick={() => setPages([...pages, box === 'shop'
            ? String(pages.length * 20) : list.data[list.data.length-1].id])}>Older</button>}
        </div>
      </div>
      {selected && <Message key={box + selected} box={box} id={selected} />}
    </div>
  </section>;
}

function Message({ box, id }: { box: string; id: string }) {
  const [detail, setDetail] = useState<Detail>();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const query = '?box=' + encodeURIComponent(box);
  useEffect(() => {
    mail('/' + id + query).then(setDetail).catch(() => setStatus('Could not load message.'));
  }, [id, query]);

  async function reply() {
    setBusy(true);
    setStatus('');
    try {
      await mail('/' + id + '/reply' + query, text);
      setText('');
      setStatus('Reply accepted by Resend.');
    } catch { setStatus('Could not confirm reply. Check Resend before retrying.'); }
    finally { setBusy(false); }
  }
  if (!detail) return <p>{status || 'Loading…'}</p>;
  return <article className="lg:col-span-2 min-w-0 break-words">
    <h3 className="font-semibold text-lg">{detail.subject}</h3>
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
