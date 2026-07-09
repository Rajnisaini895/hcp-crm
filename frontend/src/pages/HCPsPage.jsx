import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHCPs, selectAllHCPs, selectHCPsLoading } from '../store/slices/hcpSlice';
import { useNavigate } from 'react-router-dom';
import { Search, Star, UserPlus, ClipboardPen } from 'lucide-react';
import styles from './HCPsPage.module.css';

const SPECIALTIES = [
  'All', 'Cardiology', 'Oncology', 'Neurology',
  'Endocrinology', 'General Practice', 'Internal Medicine',
  'Psychiatry', 'Dermatology', 'Other',
];

export default function HCPsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hcps = useSelector(selectAllHCPs);
  const loading = useSelector(selectHCPsLoading);

  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All');

  useEffect(() => { dispatch(fetchHCPs()); }, [dispatch]);

  const filtered = hcps.filter((h) => {
    const name = `${h.first_name} ${h.last_name}`.toLowerCase();
    const matchSearch = !search || name.includes(search.toLowerCase()) ||
      (h.institution || '').toLowerCase().includes(search.toLowerCase());
    const matchSpec = specialty === 'All' || h.specialty === specialty;
    return matchSearch && matchSpec;
  });

  return (
    <div className={styles.page}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <Search size={15} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search by name or institution…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
            aria-label="Search HCPs"
          />
        </div>

        <div className={styles.filters}>
          {SPECIALTIES.map((s) => (
            <button
              key={s}
              className={`${styles.filterChip} ${specialty === s ? styles.filterActive : ''}`}
              onClick={() => setSpecialty(s)}
            >
              {s}
            </button>
          ))}
        </div>

        <button className={styles.addBtn} onClick={() => navigate('/log-interaction')}>
          <UserPlus size={15} /> Add HCP
        </button>
      </div>

      {/* Count */}
      <p className={styles.count}>
        Showing <strong>{filtered.length}</strong> of {hcps.length} HCPs
      </p>

      {/* Grid */}
      {loading ? (
        <p className={styles.loading}>Loading HCPs…</p>
      ) : (
        <div className={styles.grid}>
          {filtered.map((hcp) => (
            <div key={hcp.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.avatar}>{hcp.first_name[0]}{hcp.last_name[0]}</div>
                <div className={styles.info}>
                  <h3 className={styles.name}>
                    Dr. {hcp.first_name} {hcp.last_name}
                    {hcp.is_key_opinion_leader && (
                      <Star size={13} className={styles.kol} aria-label="KOL" />
                    )}
                  </h3>
                  <p className={styles.specialty}>{hcp.specialty}</p>
                </div>
                <span className={`${styles.seg} ${styles[`seg${hcp.prescriber_segment}`]}`}>
                  {hcp.prescriber_segment}
                </span>
              </div>

              <div className={styles.details}>
                <Row label="Institution" value={hcp.institution} />
                <Row label="Territory" value={hcp.territory} />
                <Row label="NPI" value={hcp.npi_number} />
                {hcp.email && <Row label="Email" value={hcp.email} />}
              </div>

              <button
                className={styles.logBtn}
                onClick={() => navigate('/log-interaction')}
              >
                <ClipboardPen size={13} /> Log Interaction
              </button>
            </div>
          ))}

          {filtered.length === 0 && (
            <p className={styles.empty}>No HCPs match your search.</p>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ display: 'flex', gap: 6, fontSize: 12 }}>
      <span style={{ color: 'var(--color-text-muted)', minWidth: 80 }}>{label}</span>
      <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>{value}</span>
    </div>
  );
}
