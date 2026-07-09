import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchHCPs, selectAllHCPs } from '../store/slices/hcpSlice';
import { fetchInteractions, selectInteractions } from '../store/slices/interactionSlice';
import { Users, ClipboardList, TrendingUp, Calendar, ChevronRight, Star } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import styles from './DashboardPage.module.css';

const OUTCOME_COLORS = {
  Positive: styles.outcomePositive,
  Neutral: styles.outcomeNeutral,
  'Follow-Up Required': styles.outcomeFollowUp,
  'Not Interested': styles.outcomeNegative,
  'Requested Materials': styles.outcomeInfo,
};

export default function DashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hcps = useSelector(selectAllHCPs);
  const interactions = useSelector(selectInteractions);

  useEffect(() => {
    dispatch(fetchHCPs());
    dispatch(fetchInteractions({ limit: 10 }));
  }, [dispatch]);

  const stats = [
    { label: 'Total HCPs', value: hcps.length, icon: Users, color: styles.cardBlue },
    { label: 'Interactions Logged', value: interactions.length, icon: ClipboardList, color: styles.cardGreen },
    {
      label: 'Follow-Ups Pending',
      value: interactions.filter((i) => i.follow_up_required).length,
      icon: Calendar,
      color: styles.cardOrange,
    },
    {
      label: 'Positive Outcomes',
      value: interactions.filter((i) => i.outcome === 'Positive').length,
      icon: TrendingUp,
      color: styles.cardPurple,
    },
  ];

  const recent = [...interactions].slice(0, 5);
  const kolHCPs = hcps.filter((h) => h.is_key_opinion_leader).slice(0, 4);

  return (
    <div className={styles.page}>
      {/* Stats */}
      <div className={styles.statsGrid}>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className={`${styles.statCard} ${color}`}>
            <div className={styles.statIcon}><Icon size={20} /></div>
            <div>
              <p className={styles.statValue}>{value}</p>
              <p className={styles.statLabel}>{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.grid2}>
        {/* Recent interactions */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Recent Interactions</h3>
            <button className={styles.viewAll} onClick={() => navigate('/history')}>
              View all <ChevronRight size={14} />
            </button>
          </div>
          {recent.length === 0 ? (
            <p className={styles.empty}>No interactions logged yet.</p>
          ) : (
            <div className={styles.interactionList}>
              {recent.map((i) => (
                <div key={i.id} className={styles.interactionItem}>
                  <div className={styles.interactionMeta}>
                    <span className={styles.interactionType}>{i.interaction_type}</span>
                    <span className={styles.interactionDate}>
                      {i.interaction_date
                        ? format(parseISO(i.interaction_date), 'MMM d, yyyy')
                        : 'N/A'}
                    </span>
                  </div>
                  <p className={styles.interactionSummary}>
                    {i.ai_summary || i.raw_notes?.slice(0, 120) || 'No summary available.'}
                  </p>
                  {i.outcome && (
                    <span className={`${styles.outcomeBadge} ${OUTCOME_COLORS[i.outcome] || styles.outcomeNeutral}`}>
                      {i.outcome}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* KOL HCPs */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Key Opinion Leaders</h3>
            <button className={styles.viewAll} onClick={() => navigate('/hcps')}>
              View all <ChevronRight size={14} />
            </button>
          </div>
          {kolHCPs.length === 0 ? (
            <p className={styles.empty}>No KOL HCPs found.</p>
          ) : (
            <div className={styles.hcpList}>
              {kolHCPs.map((hcp) => (
                <div key={hcp.id} className={styles.hcpItem}>
                  <div className={styles.hcpAvatar}>{hcp.first_name[0]}{hcp.last_name[0]}</div>
                  <div className={styles.hcpInfo}>
                    <span className={styles.hcpName}>
                      Dr. {hcp.first_name} {hcp.last_name}
                      <Star size={12} className={styles.kolStar} />
                    </span>
                    <span className={styles.hcpMeta}>{hcp.specialty} · {hcp.territory}</span>
                  </div>
                  <span className={`${styles.segBadge} ${styles[`seg${hcp.prescriber_segment}`]}`}>
                    {hcp.prescriber_segment}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            className={styles.ctaBtn}
            onClick={() => navigate('/log-interaction')}
          >
            <ClipboardList size={15} /> Log New Interaction
          </button>
        </div>
      </div>
    </div>
  );
}
