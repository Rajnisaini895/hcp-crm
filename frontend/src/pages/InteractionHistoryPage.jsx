import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchInteractions, selectInteractions, selectInteractionsLoading } from '../store/slices/interactionSlice';
import { format, parseISO } from 'date-fns';
import { Sparkles, MessageSquare, FileText, Calendar, Clock } from 'lucide-react';
import styles from './InteractionHistoryPage.module.css';

const OUTCOME_STYLES = {
  Positive:           { bg: '#ECFDF5', color: '#065F46' },
  Neutral:            { bg: '#F1F5F9', color: '#475569' },
  'Follow-Up Required': { bg: '#FFFBEB', color: '#92400E' },
  'Not Interested':   { bg: '#FEF2F2', color: '#991B1B' },
  'Requested Materials': { bg: '#EFF6FF', color: '#1E40AF' },
};

export default function InteractionHistoryPage() {
  const dispatch = useDispatch();
  const interactions = useSelector(selectInteractions);
  const loading = useSelector(selectInteractionsLoading);

  useEffect(() => { dispatch(fetchInteractions({ limit: 50 })); }, [dispatch]);

  return (
    <div className={styles.page}>
      {loading ? (
        <p className={styles.loading}>Loading interactions…</p>
      ) : interactions.length === 0 ? (
        <div className={styles.empty}>
          <p>No interactions logged yet.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {interactions.map((i) => {
            const outcomeStyle = OUTCOME_STYLES[i.outcome] || OUTCOME_STYLES.Neutral;
            let entities = {};
            try { entities = JSON.parse(i.ai_extracted_entities || '{}'); } catch (_) {}

            return (
              <div key={i.id} className={styles.card}>
                <div className={styles.cardLeft}>
                  <div className={styles.typeIcon}>
                    {i.source === 'chat' ? <MessageSquare size={16} /> : <FileText size={16} />}
                  </div>
                  <div className={styles.dateLine}>
                    <Calendar size={12} />
                    {i.interaction_date
                      ? format(parseISO(i.interaction_date), 'MMM d, yyyy')
                      : 'N/A'}
                  </div>
                  {i.duration_minutes && (
                    <div className={styles.dateLine}>
                      <Clock size={12} /> {i.duration_minutes}m
                    </div>
                  )}
                  <div className={styles.sourceTag} title={i.source === 'chat' ? 'Logged via AI Chat' : 'Logged via Form'}>
                    {i.source === 'chat' ? 'AI Chat' : 'Form'}
                  </div>
                </div>

                <div className={styles.cardBody}>
                  <div className={styles.cardTop}>
                    <span className={styles.interactionType}>{i.interaction_type}</span>
                    {i.outcome && (
                      <span
                        className={styles.outcomeBadge}
                        style={{ background: outcomeStyle.bg, color: outcomeStyle.color }}
                      >
                        {i.outcome}
                      </span>
                    )}
                    {i.follow_up_required && (
                      <span className={styles.followUpBadge}>Follow-up needed</span>
                    )}
                  </div>

                  {/* AI Summary */}
                  {i.ai_summary ? (
                    <div className={styles.aiSummary}>
                      <div className={styles.aiSummaryHeader}>
                        <Sparkles size={12} /> AI Summary
                      </div>
                      <p>{i.ai_summary}</p>
                    </div>
                  ) : i.raw_notes ? (
                    <p className={styles.rawNotes}>{i.raw_notes.slice(0, 200)}{i.raw_notes.length > 200 ? '…' : ''}</p>
                  ) : null}

                  {/* Products */}
                  {i.products_discussed && (
                    <div className={styles.meta}>
                      <span className={styles.metaLabel}>Products:</span>
                      <span className={styles.metaValue}>{i.products_discussed}</span>
                    </div>
                  )}

                  {/* Key topics */}
                  {entities.key_topics?.length > 0 && (
                    <div className={styles.tags}>
                      {entities.key_topics.slice(0, 4).map((t) => (
                        <span key={t} className={styles.tag}>{t}</span>
                      ))}
                    </div>
                  )}

                  <div className={styles.footer}>
                    <span className={styles.rep}>{i.rep_name}</span>
                    {i.location && <span className={styles.location}>{i.location}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
