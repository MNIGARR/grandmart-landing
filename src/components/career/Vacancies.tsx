'use client';

import { useState } from 'react';
import { CAREER, VACANCIES, type VacancyGroup } from '@/data/careers';

const TABS: (VacancyGroup | 'all')[] = ['all', 'head', 'store', 'logistics'];

export function Vacancies() {
  const [tab, setTab] = useState<VacancyGroup | 'all'>('all');
  const list = VACANCIES.filter((v) => tab === 'all' || v.group === tab);
  return (
    <>
      <div className="chips career__tabs" role="group" aria-label={CAREER.vacanciesTitle}>
        {TABS.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === 'all' ? CAREER.all : CAREER.groups[t]}
          </button>
        ))}
      </div>
      {list.length ? (
        <ul className="career__list">
          {list.map((v) => (
            <li key={v.id}>
              <a className="vacancy" href={`mailto:${CAREER.email}?subject=${encodeURIComponent(`Müraciət: ${v.title}`)}`}>
                <span className="eyebrow">{CAREER.groups[v.group]}</span>
                <h3>{v.title}</h3>
                <span className="vacancy__meta">
                  <span>{v.place}</span>
                  <span>{CAREER.ongoing}</span>
                </span>
                <b className="vacancy__apply">{CAREER.apply} <i aria-hidden="true">→</i></b>
              </a>
            </li>
          ))}
        </ul>
      ) : <p className="career__empty">{CAREER.empty}</p>}
    </>
  );
}
