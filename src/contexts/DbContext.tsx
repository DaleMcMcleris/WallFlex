import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadDb, subscribeDb } from '@/lib/db/store';
import type { AcademicYear, School, Term, WallFlexDatabase } from '@/types/database';

interface DbContextValue {
  db: WallFlexDatabase;
  school: School;
  currentAcademicYear: AcademicYear | undefined;
  currentTerm: Term | undefined;
  selectedYearId: string;
  selectedTermId: string;
  setSelectedYearId: (id: string) => void;
  setSelectedTermId: (id: string) => void;
  refresh: () => void;
}

const DbContext = createContext<DbContextValue | null>(null);

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<WallFlexDatabase>(() => loadDb());
  const currentAcademicYear = db.academic_years.find((y) => y.is_current) ?? db.academic_years[0];
  const currentTerm =
    db.terms.find((t) => t.is_current && t.academic_year_id === currentAcademicYear?.id) ??
    db.terms[0];

  const [selectedYearId, setSelectedYearId] = useState<string>(currentAcademicYear?.id ?? '');
  const [selectedTermId, setSelectedTermId] = useState<string>(currentTerm?.id ?? '');

  useEffect(() => {
    const unsub = subscribeDb(() => setDb(loadDb()));
    return unsub;
  }, []);

  useEffect(() => {
    if (!selectedYearId && currentAcademicYear?.id) setSelectedYearId(currentAcademicYear.id);
    if (!selectedTermId && currentTerm?.id) setSelectedTermId(currentTerm.id);
  }, [currentAcademicYear, currentTerm, selectedYearId, selectedTermId]);

  const school = db.schools[0];

  return (
    <DbContext.Provider
      value={{
        db,
        school,
        currentAcademicYear,
        currentTerm,
        selectedYearId,
        selectedTermId,
        setSelectedYearId,
        setSelectedTermId,
        refresh: () => setDb(loadDb()),
      }}
    >
      {children}
    </DbContext.Provider>
  );
}

export function useDb(): DbContextValue {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error('useDb must be used inside DbProvider');
  return ctx;
}
