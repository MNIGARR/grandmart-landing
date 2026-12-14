'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { CAREER, VACANCIES, type VacancyGroup } from '@/data/careers';

const TABS: (VacancyGroup | 'all')[] = ['all', 'head', 'store', 'logistics'];
const GROUP_ICON: Record<VacancyGroup, string> = { head: 'building', store: 'store', logistics: 'truck' };
const inTab = (tab: VacancyGroup | 'all') => VACANCIES.filter((v) => tab === 'all' || v.group === tab);

export function Vacancies() {
  const [tab, setTab] = useState<VacancyGroup | 'all'>('all');
  const list = inTab(tab);
  return (
    <>
      <div className="career__tabs" role="group" aria-label={CAREER.vacanciesTitle}>
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === 'all' ? CAREER.all : CAREER.groups[t]} <small>{inTab(t).length}</small>
          </button>
        ))}
      </div>
      {list.length ? (
        <ul className="career__list">
          {list.map((v) => (
            <li key={v.id}>
              <a className="vacancy" href={`mailto:${CAREER.email}?subject=${encodeURIComponent(`Müraciət: ${v.title}`)}`}>
                <span className="vacancy__top">
                  <Icon name={GROUP_ICON[v.group]} />
                  {CAREER.groups[v.group]}
                </span>
                <h3>{v.title}</h3>
                <span className="vacancy__meta">
                  <Icon name="pin" />
                  {v.place} · {CAREER.ongoing}
                </span>
                <span className="vacancy__apply">{CAREER.apply}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : <p className="career__empty">{CAREER.empty}</p>}
    </>
  );
}
