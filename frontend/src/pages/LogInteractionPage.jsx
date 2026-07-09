import React, { useState } from 'react';
import { ClipboardPen, MessageSquare, Sparkles } from 'lucide-react';
import InteractionForm from '../components/interactions/InteractionForm';
import ChatInterface from '../components/chat/ChatInterface';
import HCPSelector from '../components/hcp/HCPSelector';
import styles from './LogInteractionPage.module.css';

const TABS = [
  { id: 'form', label: 'Structured Form', icon: ClipboardPen },
  { id: 'chat', label: 'AI Chat', icon: MessageSquare },
];

export default function LogInteractionPage() {
  const [activeTab, setActiveTab] = useState('form');

  return (
    <div className={styles.page}>
      {/* Page intro */}
      <div className={styles.intro}>
        <div className={styles.introIcon}><Sparkles size={20} /></div>
        <div>
          <h2 className={styles.introTitle}>Log HCP Interaction</h2>
          <p className={styles.introSub}>
            Use the structured form for quick entry, or chat with the AI agent to log
            interactions conversationally. Both routes use Groq's <strong>gemma2-9b-it</strong> for
            intelligent summarization and entity extraction.
          </p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className={styles.tabs} role="tablist" aria-label="Log method">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={activeTab === id}
            className={`${styles.tab} ${activeTab === id ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={16} strokeWidth={1.8} />
            {label}
            {id === 'chat' && <span className={styles.aiBadge}>AI</span>}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className={styles.content}>
        {/* Left panel — shared HCP selector for chat tab */}
        {activeTab === 'chat' && (
          <div className={styles.sidebar}>
            <div className={styles.sidebarCard}>
              <p className={styles.sidebarTitle}>Active HCP Context</p>
              <p className={styles.sidebarSub}>
                Select an HCP to give the agent context for logging.
              </p>
              <HCPSelector />
            </div>

            <div className={styles.sidebarCard}>
              <p className={styles.sidebarTitle}>Agent Capabilities</p>
              <ul className={styles.capList}>
                {[
                  ['Log Interaction', 'Save with AI summary'],
                  ['Edit Interaction', 'Modify existing logs'],
                  ['HCP Profile', 'View full profile & history'],
                  ['Interaction History', 'Browse past interactions'],
                  ['Schedule Follow-Up', 'Create follow-up tasks'],
                ].map(([tool, desc]) => (
                  <li key={tool} className={styles.capItem}>
                    <span className={styles.capDot} />
                    <div>
                      <span className={styles.capTool}>{tool}</span>
                      <span className={styles.capDesc}> — {desc}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Main panel */}
        <div className={styles.panel} role="tabpanel">
          {activeTab === 'form' ? (
            <div className={styles.formCard}>
              <InteractionForm />
            </div>
          ) : (
            <div className={styles.chatCard}>
              <ChatInterface />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
