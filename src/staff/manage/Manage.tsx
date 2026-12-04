import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import BrandEditor from './BrandEditor';
import MenuEditor from './MenuEditor';
import { NearbyEditor, TablesEditor } from './TablesNearbyEditor';
import TeamEditor from './TeamEditor';
import RegularsEditor from './RegularsEditor';
import SalesReport from './SalesReport';
import type { Staff } from '../../lib/types';
import '../../styles/manage.css';
import { t } from '../i18n';

/** Verwaltung für Inhaber und Leitung: Speisekarte, Design, Tische, Tipps, Team, Umsatz. */
export default function Manage({ rid, role, onChanged }: { rid: string; role: Staff['role']; onChanged: () => void }) {
  const [languages, setLanguages] = useState<string[]>(['de']);
  const [base, setBase] = useState('de');
  const [v, setV] = useState(0);
  useEffect(() => {
    supabase.from('restaurants').select('languages,default_language').eq('id', rid).single().then(({ data }) => {
      if (!data) return;
      setBase(data.default_language || 'de');
      setLanguages(data.languages.includes(data.default_language) ? data.languages : [data.default_language, ...data.languages]);
    });
  }, [rid, v]);
  const saved = () => { setV((x) => x + 1); onChanged(); };
  return (
    <div>
      <nav className="m-subnav">
        <NavLink to="/app/verwaltung/karte">{t('Speisekarte')}</NavLink>
        <NavLink to="/app/verwaltung/design">{t('Restaurant & Design')}</NavLink>
        <NavLink to="/app/verwaltung/tische">{t('Tische')}</NavLink>
        <NavLink to="/app/verwaltung/tipps">{t('Tipps in der Nähe')}</NavLink>
        <NavLink to="/app/verwaltung/team">{t('Team')}</NavLink>
        <NavLink to="/app/verwaltung/stammgaeste">{t('Stammgäste')}</NavLink>
        <NavLink to="/app/verwaltung/umsatz">{t('Umsatz')}</NavLink>
      </nav>
      <Routes>
        <Route index element={<Navigate to="karte" replace />} />
        <Route path="karte" element={<MenuEditor key={rid} rid={rid} languages={languages} base={base} />} />
        <Route path="design" element={<BrandEditor key={rid} rid={rid} onSaved={saved} />} />
        <Route path="tische" element={<TablesEditor key={rid} rid={rid} onSaved={saved} />} />
        <Route path="tipps" element={<NearbyEditor key={rid} rid={rid} languages={languages} base={base} />} />
        <Route path="stammgaeste" element={<RegularsEditor key={rid} rid={rid} />} />
        <Route path="umsatz" element={<SalesReport key={rid} rid={rid} />} />
        <Route path="team" element={<TeamEditor key={rid} rid={rid} myRole={role} onSaved={onChanged} />} />
      </Routes>
    </div>
  );
}
