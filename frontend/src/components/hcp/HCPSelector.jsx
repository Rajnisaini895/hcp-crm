import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHCPs, selectHCP, selectAllHCPs, selectHCPsLoading, selectSelectedHCP } from '../../store/slices/hcpSlice';
import { Search, UserCheck, Star, ChevronDown, X } from 'lucide-react';
import styles from './HCPSelector.module.css';

export default function HCPSelector() {
  const dispatch = useDispatch();
  const hcps = useSelector(selectAllHCPs);
  const selected = useSelector(selectSelectedHCP);
  const loading = useSelector(selectHCPsLoading);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (hcps.length === 0) dispatch(fetchHCPs());
  }, [dispatch, hcps.length]);

  const filtered = hcps.filter((h) => {
    const name = `${h.first_name} ${h.last_name}`.toLowerCase();
    const inst = (h.institution || '').toLowerCase();
    const q = query.toLowerCase();
    return name.includes(q) || inst.includes(q) || h.specialty.toLowerCase().includes(q);
  });

  const handleSelect = (hcp) => {
    dispatch(selectHCP(hcp));
    setOpen(false);
    setQuery('');
  };

  const handleClear = (e) => {
    e.stopPropagation();
    dispatch(selectHCP(null));
  };

  return (
    <div className={styles.wrapper}>
      <label className={styles.label}>
        <UserCheck size={15} />
        Healthcare Professional
        <span className={styles.required}>*</span>
      </label>

      {/* Trigger */}
      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.triggerOpen : ''} ${selected ? styles.triggerSelected : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected ? (
          <span className={styles.selectedInfo}>
            <span className={styles.selectedName}>
              Dr. {selected.first_name} {selected.last_name}
              {selected.is_key_opinion_leader && (
                <Star size={12} className={styles.kol} aria-label="Key Opinion Leader" />
              )}
            </span>
            <span className={styles.selectedMeta}>
              {selected.specialty} · {selected.institution}
            </span>
          </span>
        ) : (
          <span className={styles.placeholder}>Search and select an HCP…</span>
        )}
        <span className={styles.triggerIcons}>
          {selected && (
            <span
              role="button"
              tabIndex={0}
              className={styles.clearBtn}
              onClick={handleClear}
              onKeyDown={(e) => e.key === 'Enter' && handleClear(e)}
              aria-label="Clear selection"
            >
              <X size={14} />
            </span>
          )}
          <ChevronDown size={16} className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} />
        </span>
      </button>

      {/* Dropdown */}
      {open && (
        <div className={styles.dropdown} role="listbox" aria-label="Select HCP">
          <div className={styles.searchBox}>
            <Search size={15} className={styles.searchIcon} />
            <input
              autoFocus
              type="text"
              placeholder="Search by name, specialty, institution…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={styles.searchInput}
              aria-label="Search HCPs"
            />
          </div>

          <div className={styles.list}>
            {loading && <p className={styles.status}>Loading HCPs…</p>}
            {!loading && filtered.length === 0 && (
              <p className={styles.status}>No HCPs found for "{query}"</p>
            )}
            {filtered.map((hcp) => (
              <button
                key={hcp.id}
                type="button"
                role="option"
                aria-selected={selected?.id === hcp.id}
                className={`${styles.option} ${selected?.id === hcp.id ? styles.optionSelected : ''}`}
                onClick={() => handleSelect(hcp)}
              >
                <div className={styles.optionAvatar}>
                  {hcp.first_name[0]}{hcp.last_name[0]}
                </div>
                <div className={styles.optionInfo}>
                  <span className={styles.optionName}>
                    Dr. {hcp.first_name} {hcp.last_name}
                    {hcp.is_key_opinion_leader && (
                      <span className={styles.kolBadge}>KOL</span>
                    )}
                  </span>
                  <span className={styles.optionMeta}>
                    {hcp.specialty} · {hcp.institution || 'Unknown Institution'}
                  </span>
                </div>
                <span className={`${styles.segBadge} ${styles[`seg${hcp.prescriber_segment}`]}`}>
                  {hcp.prescriber_segment}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
