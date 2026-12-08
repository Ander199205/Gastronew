import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import BrandEditor from './BrandEditor';
import MenuEditor from './MenuEditor';
import { NearbyEditor, TablesEditor } from './TablesNearbyEditor';
import TeamEditor from './TeamEditor';
import RegularsEditor from './RegularsEditor';
import SupportAccess from './SupportAccess';
import SalesReport from './SalesReport';
import type { Staff } from '../../lib/types';
import '../../styles/manage.css';
import { t } from '../i18n';

export type ManageTab = 'karte' | 'design' | 'tische' | 'tipps' | 'team' | 'stammgaeste' | 'umsatz' | 'zugriff';
export const TABS: [ManageTab, string][] = [
  ['karte', 'Speisekarte'], ['design', 'Restaurant & Design'], ['tische', 'Tische'], ['tipps', 'Tipps in der Nähe'],
  ['team', 'Team'], ['stammgaeste', 'Stammgäste'], ['umsatz', 'Umsatz'], ['zugriff', 'Zugriff von abWeb'],
];

/**
 * Verwaltung für Inhaber und Leitung (Chef-Portal): Speisekarte, Design, Tische, Tipps, Team, Stammgäste, Umsatz, Zugriff von abWeb.
 * Im abWeb Portal mit anderer Adresse (base) und nur den Bereichen, die abWeb gerade sehen darf (tabs).
 */
export default function Manage({ rid, role, onChanged, base: path = '/chef', tabs = TABS.map(([k]) => k), hideNav }: {
  rid: string; role: Staff['role']; onChanged: () => void; base?: string; tabs?: ManageTab[];
  /** Im Chef-Portal steht die Navigation an der Seite, nicht hier. */
  hideNav?: boolean;
}) {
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
      {!hideNav && <nav className="m-subnav">
        {TABS.filter(([k]) => tabs.includes(k)).map(([k, label]) => <NavLink key={k} to={`${path}/${k}`}>{t(label)}</NavLink>)}
      </nav>}
      <Routes>
        <Route index element={<Navigate to={tabs[0]} replace />} />
        {tabs.includes('karte') && <Route path="karte" element={<MenuEditor key={rid} rid={rid} languages={languages} base={base} />} />}
        {tabs.includes('design') && <Route path="design" element={<BrandEditor key={rid} rid={rid} onSaved={saved} />} />}
        {tabs.includes('tische') && <Route path="tische" element={<TablesEditor key={rid} rid={rid} onSaved={saved} />} />}
        {tabs.includes('tipps') && <Route path="tipps" element={<NearbyEditor key={rid} rid={rid} languages={languages} base={base} />} />}
        {tabs.includes('stammgaeste') && <Route path="stammgaeste" element={<RegularsEditor key={rid} rid={rid} />} />}
        {tabs.includes('team') && <Route path="team" element={<TeamEditor key={rid} rid={rid} myRole={role} onSaved={onChanged} />} />}
        {tabs.includes('umsatz') && <Route path="umsatz" element={<SalesReport key={rid} rid={rid} />} />}
        {tabs.includes('zugriff') && <Route path="zugriff" element={<SupportAccess key={rid} rid={rid} />} />}
        <Route path="*" element={<Navigate to={`${path}/${tabs[0]}`} replace />} />
      </Routes>
    </div>
  );
}
