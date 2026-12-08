import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { langName, locale, t } from '../../staff/i18n';

/** Eine Bewertung, wie sie staff_feedback_list liefert. */
export interface Fb {
  id: string; rating: number; comment: string | null; language: string | null; created_at: string;
  status: 'neu' | 'erledigt'; note: string | null; note_at: string | null; note_by: string | null;
  profile: { name: string | null; visits: number } | null;
  visit: { table: number | null; waiter: string | null; guests: number; created_at: string; bill_requested_at: string | null; closed_at: string | null; tip_percent: number };
  orders: { number: number; status: string; created_at: string; accepted_at: string | null; ready_at: string | null; served_at: string | null; items: { name: string; qty: number }[] }[];
  day_avg_ready: number | null;
}

/** Schlecht = 1 bis 3 Sterne: diese kommen als Hinweis zum Chef. */
export const isBad = (f: Pick<Fb, 'rating'>) => f.rating <= 3;

export async function loadFeedback(rid: string, days = 30): Promise<Fb[]> {
  const { data, error } = await supabase.rpc('staff_feedback_list', { p_rid: rid, p_days: days });
  if (error) throw error;
  return (data || []) as Fb[];
}

const mins = (a: string | null, b: string | null) => (a && b ? Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000)) : null);
const hm = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
const when = (iso: string) => new Date(iso).toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const starStr = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

/**
 * Vorbereitete Begründung aus den Daten des Besuchs: was passiert ist, mögliche Ursachen, nächster Schritt.
 * Nur ein Vorschlag – der Chef kann alles ändern, bevor er speichert.
 */
export function draftNote(f: Fb): string {
  const v = f.visit;
  const out: string[] = [];
  out.push(`${t('Bewertung')}: ${f.rating}/5 ★`);
  if (f.comment) out.push(`${t('Kommentar des Gastes')}${f.language ? ` (${langName(f.language)})` : ''}: „${f.comment}“`);
  out.push('', t('Was passiert ist:'));
  const stay = mins(v.created_at, v.closed_at);
  out.push('• ' + t('Tisch {t}, {g} Gäste, Service: {w}.', { t: v.table ?? '–', g: v.guests, w: v.waiter || t('niemand zugeteilt') })
    + ' ' + (v.closed_at ? t('Besuch von {a} bis {b} ({m} Min.).', { a: hm(v.created_at), b: hm(v.closed_at), m: stay }) : t('Besuch ab {a}.', { a: hm(v.created_at) })));
  const causes: string[] = [];
  const avg = f.day_avg_ready;
  for (const o of f.orders) {
    const items = o.items.map((i) => `${i.qty}× ${i.name}`).join(', ');
    const acc = mins(o.created_at, o.accepted_at), rdy = mins(o.created_at, o.ready_at), srv = mins(o.created_at, o.served_at);
    const parts = [acc !== null && t('angenommen nach {m} Min.', { m: acc }), rdy !== null && t('fertig nach {m} Min.', { m: rdy }), srv !== null && t('serviert nach {m} Min.', { m: srv })].filter(Boolean);
    out.push('• ' + t('Bestellung #{n} um {h}', { n: o.number, h: hm(o.created_at) }) + (items ? ` (${items})` : '') + (parts.length ? ': ' + parts.join(', ') : '') + (o.status === 'cancelled' ? ' – ' + t('storniert') : ''));
    if (o.status === 'cancelled') causes.push(t('Bestellung #{n} wurde storniert.', { n: o.number }));
    if (acc !== null && acc > 8) causes.push(t('Service: Bestellung #{n} wurde erst nach {m} Min. angenommen.', { n: o.number, m: acc }));
    if (rdy !== null && rdy > Math.max(25, (avg || 0) * 1.5)) causes.push(avg ? t('Küche: Bestellung #{n} brauchte {m} Min. bis fertig (Schnitt an dem Tag: {a} Min.).', { n: o.number, m: rdy, a: avg }) : t('Küche: Bestellung #{n} brauchte {m} Min. bis fertig.', { n: o.number, m: rdy }));
    const wait = mins(o.ready_at, o.served_at);
    if (wait !== null && wait > 8) causes.push(t('Service: Bestellung #{n} stand {m} Min. fertig an der Ausgabe.', { n: o.number, m: wait }));
  }
  if (!f.orders.length) out.push('• ' + t('Keine Bestellung über die App.'));
  const bill = mins(v.bill_requested_at, v.closed_at);
  if (bill !== null) {
    out.push('• ' + t('Rechnung: {m} Min. vom Wunsch bis zum Bezahlen.', { m: bill }));
    if (bill > 10) causes.push(t('Bezahlen: {m} Min. Wartezeit auf die Rechnung.', { m: bill }));
  }
  out.push('', t('Mögliche Ursachen:'));
  out.push(...(causes.length ? causes.map((c) => '• ' + c) : ['• ' + t('In den Daten der App ist nichts Auffälliges zu sehen. Am besten kurz mit {w} sprechen.', { w: v.waiter || t('dem Team') })]));
  out.push('', t('Nächster Schritt:'));
  out.push('• ' + t('Im Team besprechen, was wir ändern.'));
  if (f.profile) out.push('• ' + t('{n} ist Stammgast ({v} Besuche): persönlich melden und entschuldigen.', { n: f.profile.name || t('Der Gast'), v: f.profile.visits }));
  return out.join('\n');
}

type Filter = 'bad' | 'open' | 'all';

/** Chef-Portal › Bewertungen: Sterne und Kommentare der Gäste; schlechte mit vorbereiteter, änderbarer Begründung. */
export default function Feedback({ rid }: { rid: string }) {
  const [list, setList] = useState<Fb[] | null>(null);
  const [err, setErr] = useState(false);
  const [filter, setFilter] = useState<Filter>('bad');
  const [v, setV] = useState(0);
  useEffect(() => {
    let live = true;
    loadFeedback(rid, 90).then((l) => { if (live) setList(l); }).catch(() => { if (live) setErr(true); });
    return () => { live = false; };
  }, [rid, v]);

  const stats = useMemo(() => {
    const l = list || [];
    const avg = l.length ? l.reduce((a, f) => a + f.rating, 0) / l.length : 0;
    return { n: l.length, avg, bad: l.filter(isBad).length, open: l.filter((f) => isBad(f) && f.status === 'neu').length };
  }, [list]);

  if (err) return <p className="s-hint">{t('Konnte nicht geladen werden. Bitte später noch einmal versuchen.')}</p>;
  if (!list) return <p className="s-hint">{t('Lädt…')}</p>;
  const shown = list.filter((f) => filter === 'all' || (filter === 'bad' ? isBad(f) : isBad(f) && f.status === 'neu'));
  return (
    <div className="c-fb">
      <h1>{t('Bewertungen')}</h1>
      <p className="s-hint">{t('Am Ende des Besuchs geben die Gäste Sterne und können schreiben, was wir besser machen können. Bei 1 bis 3 Sternen bekommen Sie hier einen Hinweis mit einer vorbereiteten Begründung aus den Daten des Besuchs. Sie können sie ändern und speichern.')}</p>
      <div className="r-kpis">
        <div><b>{stats.n ? stats.avg.toFixed(1).replace('.', ',') + ' ★' : '–'}</b><span>{t('Ø Sterne (90 Tage)')}</span></div>
        <div><b>{stats.n}</b><span>{t('Bewertungen')}</span></div>
        <div><b>{stats.bad}</b><span>{t('Schlecht (1–3 ★)')}</span></div>
        <div className={stats.open ? 'c-kpi-alert' : ''}><b>{stats.open}</b><span>{t('Offen')}</span></div>
      </div>
      <div className="c-fb-filter" role="tablist">
        {([['bad', 'Schlechte'], ['open', 'Offen'], ['all', 'Alle']] as [Filter, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={filter === k} className={`s-btn sm ${filter === k ? '' : 'ghost'}`} onClick={() => setFilter(k)}>{t(l)}</button>
        ))}
      </div>
      {!shown.length && <p className="s-hint">{filter === 'all' ? t('Noch keine Bewertungen.') : t('Keine schlechten Bewertungen offen. Gut so!')}</p>}
      {shown.map((f) => <FbCard key={f.id} f={f} onSaved={() => setV((x) => x + 1)} />)}
    </div>
  );
}

function FbCard({ f, onSaved }: { f: Fb; onSaved: () => void }) {
  const bad = isBad(f);
  const [note, setNote] = useState(() => f.note || (bad ? draftNote(f) : ''));
  const [open, setOpen] = useState(bad && f.status === 'neu');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function save(done: boolean) {
    setBusy(true); setMsg('');
    const { error } = await supabase.rpc('staff_feedback_save', { p_id: f.id, p_note: note, p_done: done });
    setBusy(false);
    if (error) { setMsg(t('Das hat nicht geklappt. Bitte erneut versuchen.')); return; }
    setMsg(t('Gespeichert.'));
    onSaved();
  }
  const who = f.profile ? `${f.profile.name || t('Stammgast')} · ${t('Stammgast')} (${t('{n} Besuche', { n: f.profile.visits })})` : t('Ohne Namen');
  return (
    <article className={`c-fb-card ${bad ? 'bad' : ''} ${f.status}`}>
      <header>
        <span className="c-fb-stars" aria-label={t('{n} von 5 Sternen', { n: f.rating })}>{starStr(f.rating)}</span>
        <span className="c-fb-meta">{when(f.created_at)} · {t('Tisch')} {f.visit.table ?? '–'} · {f.visit.waiter || '–'}</span>
        {bad && <span className={`c-fb-badge ${f.status}`}>{f.status === 'neu' ? t('Neu') : t('Erledigt')}</span>}
      </header>
      <p className="c-fb-who">{who}</p>
      {f.comment
        ? <blockquote>„{f.comment}“{f.language && f.language !== 'de' && <small> · {langName(f.language)}</small>}</blockquote>
        : <p className="c-fb-none">{t('Ohne Kommentar.')}</p>}
      {(bad || f.note) && (
        <div className="c-fb-note">
          <button className="s-link" onClick={() => setOpen((x) => !x)} aria-expanded={open}>
            {open ? t('Begründung ausblenden') : f.note ? t('Begründung ansehen') : t('Begründung vorbereitet – ansehen')}
          </button>
          {open && (
            <>
              <textarea rows={Math.min(18, note.split('\n').length + 1)} value={note} onChange={(e) => setNote(e.target.value)} aria-label={t('Begründung')} maxLength={3000} />
              <div className="c-fb-actions">
                <button className="s-btn" disabled={busy} onClick={() => save(true)}>{t('Speichern & erledigt')}</button>
                <button className="s-btn ghost" disabled={busy} onClick={() => save(false)}>{t('Nur speichern')}</button>
                <button className="s-btn ghost" disabled={busy} onClick={() => setNote(draftNote(f))}>{t('Vorschlag neu erstellen')}</button>
              </div>
              {f.note_at && <p className="s-hint">{t('Zuletzt gespeichert: {d}', { d: when(f.note_at) })}{f.note_by ? ` · ${f.note_by}` : ''}</p>}
              {msg && <p className="s-hint" role="status">{msg}</p>}
            </>
          )}
        </div>
      )}
    </article>
  );
}
