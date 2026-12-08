import { tx } from '../../lib/util';
import { call, type Svc } from '../views';
import { getStaffLang, t } from '../i18n';
import '../../styles/kellner.css';

// ================================================================ Karte (ausverkauft)
export function SoldOut({ svc, dark }: { svc: Svc; dark?: boolean }) {
  return (
    <div className={`w-soldout ${dark ? 'dark' : ''}`}>
      <p className="w-note">{t('Tippen Sie auf ein Gericht, um es für heute als ausverkauft zu markieren. Gäste sehen es sofort.')}</p>
      {svc.data.cats.map((c) => {
        const list = svc.data.menu.filter((i) => i.category_id === c.id);
        if (!list.length) return null;
        return (
          <section key={c.id}>
            <p className="w-cat">{tx(c.name, getStaffLang())}</p>
            {list.map((i) => (
              <button key={i.id} className={`w-toggle ${i.sold_out ? 'off' : ''}`}
                onClick={async () => { if (await call('staff_set_sold_out', { p_item: i.id, p_sold_out: !i.sold_out })) svc.reload(); }}>
                <span>{tx(i.name, getStaffLang())}</span><em>{i.sold_out ? t('Ausverkauft') : t('Verfügbar')}</em>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}
