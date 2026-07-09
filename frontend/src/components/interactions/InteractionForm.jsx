import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Calendar, Clock, MapPin, Pill, Package,
  FileText, Sparkles, CheckCircle, ChevronDown, Loader2
} from 'lucide-react';
import {
  createInteraction,
  previewSummary,
  clearSummaryPreview,
  selectInteractionSubmitting,
  selectSummaryPreview,
  selectSummaryLoading,
  clearLastCreated,
} from '../../store/slices/interactionSlice';
import { selectSelectedHCP } from '../../store/slices/hcpSlice';
import HCPSelector from '../hcp/HCPSelector';
import styles from './InteractionForm.module.css';

const INTERACTION_TYPES = [
  'In-Person Visit', 'Phone Call', 'Virtual Meeting',
  'Conference', 'Email', 'Sample Drop', 'Other',
];

const OUTCOMES = [
  'Positive', 'Neutral', 'Follow-Up Required',
  'Not Interested', 'Requested Materials',
];

const PRODUCTS = [
  'CardioMax 10mg', 'CardioMax 20mg', 'NeuroShield XR',
  'OncoCare IV', 'DiabetEase 500mg', 'PulmoRelief Inhaler',
  'ImmunoBoost Injection',
];

const DEFAULT_FORM = {
  rep_name: 'Field Rep',
  interaction_type: '',
  interaction_date: new Date().toISOString().slice(0, 16),
  duration_minutes: '',
  location: '',
  products_discussed: '',
  samples_provided: '',
  raw_notes: '',
  outcome: '',
  follow_up_required: false,
  follow_up_notes: '',
};

export default function InteractionForm({ onSuccess }) {
  const dispatch = useDispatch();
  const selectedHCP = useSelector(selectSelectedHCP);
  const submitting = useSelector(selectInteractionSubmitting);
  const summaryPreview = useSelector(selectSummaryPreview);
  const summaryLoading = useSelector(selectSummaryLoading);

  const [form, setForm] = useState(DEFAULT_FORM);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  // Keep products_discussed in sync with the multi-select
  useEffect(() => {
    setForm((f) => ({ ...f, products_discussed: selectedProducts.join(', ') }));
  }, [selectedProducts]);

  // Clear summary when notes change
  useEffect(() => {
    dispatch(clearSummaryPreview());
  }, [form.raw_notes, dispatch]);

  const validate = () => {
    const errs = {};
    if (!selectedHCP) errs.hcp = 'Please select an HCP.';
    if (!form.interaction_type) errs.interaction_type = 'Required';
    if (!form.interaction_date) errs.interaction_date = 'Required';
    if (!form.raw_notes.trim()) errs.raw_notes = 'Notes are required.';
    return errs;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const toggleProduct = (product) => {
    setSelectedProducts((prev) =>
      prev.includes(product) ? prev.filter((p) => p !== product) : [...prev, product]
    );
  };

  const handlePreviewSummary = () => {
    if (!form.raw_notes.trim()) return toast.error('Add some notes first.');
    dispatch(previewSummary({
      raw_notes: form.raw_notes,
      hcp_name: selectedHCP ? `Dr. ${selectedHCP.first_name} ${selectedHCP.last_name}` : '',
      products: form.products_discussed,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Please fix the highlighted fields.');
      return;
    }

    const payload = {
      ...form,
      hcp_id: selectedHCP.id,
      interaction_date: new Date(form.interaction_date).toISOString(),
      duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
      source: 'form',
    };

    const result = await dispatch(createInteraction(payload));
    if (createInteraction.fulfilled.match(result)) {
      toast.success('Interaction logged successfully!');
      setSubmitted(true);
      setForm(DEFAULT_FORM);
      setSelectedProducts([]);
      dispatch(clearSummaryPreview());
      onSuccess?.(result.payload);
    } else {
      toast.error(result.payload || 'Failed to log interaction.');
    }
  };

  const handleReset = () => {
    setForm(DEFAULT_FORM);
    setSelectedProducts([]);
    setErrors({});
    setSubmitted(false);
    dispatch(clearLastCreated());
    dispatch(clearSummaryPreview());
  };

  if (submitted) {
    return (
      <div className={styles.successState}>
        <div className={styles.successIcon}><CheckCircle size={40} /></div>
        <h3>Interaction Logged!</h3>
        <p>The interaction has been saved and the AI summary is ready.</p>
        {summaryPreview?.summary && (
          <div className={styles.successSummary}>
            <p className={styles.summaryLabel}>AI Summary</p>
            <p>{summaryPreview.summary}</p>
          </div>
        )}
        <button className={styles.btnPrimary} onClick={handleReset}>
          Log Another Interaction
        </button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Log Interaction Form">
      {/* HCP Selector */}
      <div className={styles.section}>
        <HCPSelector />
        {errors.hcp && <span className={styles.errorMsg}>{errors.hcp}</span>}
      </div>

      <div className={styles.divider} />

      {/* Interaction details */}
      <div className={styles.section}>
        <p className={styles.sectionTitle}>Interaction Details</p>

        <div className={styles.grid2}>
          {/* Type */}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="interaction_type">
              <ChevronDown size={14} /> Interaction Type <span className={styles.req}>*</span>
            </label>
            <div className={styles.selectWrapper}>
              <select
                id="interaction_type"
                name="interaction_type"
                value={form.interaction_type}
                onChange={handleChange}
                className={`${styles.select} ${errors.interaction_type ? styles.inputError : ''}`}
                aria-required="true"
              >
                <option value="">Select type…</option>
                {INTERACTION_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            {errors.interaction_type && <span className={styles.errorMsg}>{errors.interaction_type}</span>}
          </div>

          {/* Date */}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="interaction_date">
              <Calendar size={14} /> Date & Time <span className={styles.req}>*</span>
            </label>
            <input
              id="interaction_date"
              type="datetime-local"
              name="interaction_date"
              value={form.interaction_date}
              onChange={handleChange}
              className={`${styles.input} ${errors.interaction_date ? styles.inputError : ''}`}
              aria-required="true"
            />
            {errors.interaction_date && <span className={styles.errorMsg}>{errors.interaction_date}</span>}
          </div>

          {/* Duration */}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="duration_minutes">
              <Clock size={14} /> Duration (minutes)
            </label>
            <input
              id="duration_minutes"
              type="number"
              name="duration_minutes"
              value={form.duration_minutes}
              onChange={handleChange}
              min={1}
              max={480}
              placeholder="e.g. 30"
              className={styles.input}
            />
          </div>

          {/* Location */}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="location">
              <MapPin size={14} /> Location
            </label>
            <input
              id="location"
              type="text"
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g. HCP's Office, Virtual"
              className={styles.input}
            />
          </div>

          {/* Outcome */}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="outcome">
              <ChevronDown size={14} /> Outcome
            </label>
            <div className={styles.selectWrapper}>
              <select
                id="outcome"
                name="outcome"
                value={form.outcome}
                onChange={handleChange}
                className={styles.select}
              >
                <option value="">Select outcome…</option>
                {OUTCOMES.map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>

          {/* Rep Name */}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="rep_name">
              Rep Name
            </label>
            <input
              id="rep_name"
              type="text"
              name="rep_name"
              value={form.rep_name}
              onChange={handleChange}
              placeholder="Your name"
              className={styles.input}
            />
          </div>
        </div>
      </div>

      <div className={styles.divider} />

      {/* Products */}
      <div className={styles.section}>
        <p className={styles.sectionTitle}><Pill size={15} /> Products Discussed</p>
        <div className={styles.productGrid}>
          {PRODUCTS.map((p) => (
            <button
              key={p}
              type="button"
              className={`${styles.productChip} ${selectedProducts.includes(p) ? styles.productChipActive : ''}`}
              onClick={() => toggleProduct(p)}
              aria-pressed={selectedProducts.includes(p)}
            >
              {p}
            </button>
          ))}
        </div>

        <div className={styles.field} style={{ marginTop: 14 }}>
          <label className={styles.label} htmlFor="samples_provided">
            <Package size={14} /> Samples Provided
          </label>
          <input
            id="samples_provided"
            type="text"
            name="samples_provided"
            value={form.samples_provided}
            onChange={handleChange}
            placeholder="e.g. CardioMax 10mg ×4, NeuroShield XR ×2"
            className={styles.input}
          />
        </div>
      </div>

      <div className={styles.divider} />

      {/* Notes */}
      <div className={styles.section}>
        <p className={styles.sectionTitle}><FileText size={15} /> Interaction Notes</p>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="raw_notes">
            Notes <span className={styles.req}>*</span>
          </label>
          <textarea
            id="raw_notes"
            name="raw_notes"
            value={form.raw_notes}
            onChange={handleChange}
            rows={5}
            placeholder="Describe the interaction in detail. The AI will automatically summarize and extract key entities…"
            className={`${styles.textarea} ${errors.raw_notes ? styles.inputError : ''}`}
            aria-required="true"
          />
          {errors.raw_notes && <span className={styles.errorMsg}>{errors.raw_notes}</span>}
        </div>

        {/* AI Preview */}
        <button
          type="button"
          className={styles.previewBtn}
          onClick={handlePreviewSummary}
          disabled={summaryLoading || !form.raw_notes.trim()}
          aria-busy={summaryLoading}
        >
          {summaryLoading ? (
            <><Loader2 size={15} className={styles.spin} /> Generating summary…</>
          ) : (
            <><Sparkles size={15} /> Preview AI Summary</>
          )}
        </button>

        {summaryPreview && (
          <div className={styles.summaryCard} role="region" aria-label="AI Summary Preview">
            <div className={styles.summaryHeader}>
              <Sparkles size={14} />
              <span>AI Summary Preview</span>
              <span className={`${styles.sentiment} ${styles[`sentiment${summaryPreview.extracted_entities?.sentiment}`]}`}>
                {summaryPreview.extracted_entities?.sentiment}
              </span>
            </div>
            <p className={styles.summaryText}>{summaryPreview.summary}</p>
            {summaryPreview.extracted_entities?.key_topics?.length > 0 && (
              <div className={styles.entityRow}>
                <span className={styles.entityLabel}>Topics:</span>
                {summaryPreview.extracted_entities.key_topics.map((t) => (
                  <span key={t} className={styles.entityChip}>{t}</span>
                ))}
              </div>
            )}
            {summaryPreview.extracted_entities?.next_steps?.length > 0 && (
              <div className={styles.entityRow}>
                <span className={styles.entityLabel}>Next Steps:</span>
                {summaryPreview.extracted_entities.next_steps.map((s) => (
                  <span key={s} className={`${styles.entityChip} ${styles.entityChipGreen}`}>{s}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className={styles.divider} />

      {/* Follow-up */}
      <div className={styles.section}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            name="follow_up_required"
            checked={form.follow_up_required}
            onChange={handleChange}
            className={styles.checkbox}
          />
          <span>Follow-up required</span>
        </label>
        {form.follow_up_required && (
          <div className={styles.field} style={{ marginTop: 10 }}>
            <textarea
              name="follow_up_notes"
              value={form.follow_up_notes}
              onChange={handleChange}
              rows={2}
              placeholder="Describe the follow-up action needed…"
              className={styles.textarea}
            />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        <button type="button" className={styles.btnSecondary} onClick={handleReset}>
          Clear Form
        </button>
        <button
          type="submit"
          className={styles.btnPrimary}
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting ? (
            <><Loader2 size={16} className={styles.spin} /> Logging…</>
          ) : (
            'Log Interaction'
          )}
        </button>
      </div>
    </form>
  );
}
