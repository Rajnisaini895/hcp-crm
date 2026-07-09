import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  sendAgentMessage, addUserMessage,
  selectAgentMessages, selectAgentLoading,
  selectSuggestedActions, clearConversation,
} from '../../store/slices/agentSlice';
import { selectSelectedHCP } from '../../store/slices/hcpSlice';
import {
  Send, Bot, User, Sparkles, Wrench,
  RotateCcw, ChevronRight, Loader2
} from 'lucide-react';
import styles from './ChatInterface.module.css';

const STARTER_PROMPTS = [
  "Log a 30-minute in-person visit with the selected HCP today. We discussed CardioMax 10mg efficacy. The doctor was receptive and asked for more clinical trial data.",
  "Get the interaction history for the selected HCP.",
  "Schedule a follow-up for next Monday to send CardioMax trial data.",
  "What was discussed in the last interaction with this HCP?",
];

export default function ChatInterface() {
  const dispatch = useDispatch();
  const messages = useSelector(selectAgentMessages);
  const loading = useSelector(selectAgentLoading);
  const suggestedActions = useSelector(selectSuggestedActions);
  const selectedHCP = useSelector(selectSelectedHCP);

  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const buildHistory = () =>
    messages.map((m) => ({ role: m.role, content: m.content }));

  const handleSend = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');
    dispatch(addUserMessage(msg));
    dispatch(
      sendAgentMessage({
        message: msg,
        conversationHistory: buildHistory(),
        hcpId: selectedHCP?.id,
        repName: 'Field Rep',
      })
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.chatHeader}>
        <div className={styles.agentInfo}>
          <div className={styles.agentAvatar}>
            <Bot size={18} />
          </div>
          <div>
            <p className={styles.agentName}>HCP CRM Agent</p>
            <p className={styles.agentModel}>gemma2-9b-it · LangGraph</p>
          </div>
        </div>
        {selectedHCP && (
          <div className={styles.contextBadge}>
            <span>Context: Dr. {selectedHCP.first_name} {selectedHCP.last_name}</span>
          </div>
        )}
        <button
          className={styles.clearBtn}
          onClick={() => dispatch(clearConversation())}
          title="Clear conversation"
          aria-label="Clear conversation"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      {/* Messages */}
      <div className={styles.messages} role="log" aria-live="polite" aria-label="Chat messages">
        {messages.length === 0 && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}><Sparkles size={28} /></div>
            <h3>AI-Powered Interaction Logging</h3>
            <p>
              Describe your HCP interaction in natural language and I'll log it for you,
              extract key insights, and suggest follow-ups.
            </p>
            {!selectedHCP && (
              <div className={styles.hintBox}>
                Tip: Select an HCP in the panel above for better context.
              </div>
            )}
            <div className={styles.starters}>
              <p className={styles.startersLabel}>Try asking:</p>
              {STARTER_PROMPTS.map((p) => (
                <button
                  key={p}
                  className={styles.starter}
                  onClick={() => handleSend(p)}
                >
                  <ChevronRight size={13} />
                  <span>{p}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`${styles.message} ${msg.role === 'user' ? styles.messageUser : styles.messageAssistant}`}
          >
            <div className={styles.avatar}>
              {msg.role === 'user' ? <User size={15} /> : <Bot size={15} />}
            </div>
            <div className={styles.bubble}>
              <p className={styles.bubbleContent}>{msg.content}</p>

              {/* Tool calls badge */}
              {msg.toolCalls?.length > 0 && (
                <div className={styles.toolCalls}>
                  {msg.toolCalls.map((tc, ti) => (
                    <span key={ti} className={styles.toolBadge}>
                      <Wrench size={11} /> {tc.tool}
                    </span>
                  ))}
                </div>
              )}

              <span className={styles.timestamp}>
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className={`${styles.message} ${styles.messageAssistant}`}>
            <div className={styles.avatar}><Bot size={15} /></div>
            <div className={styles.bubble}>
              <div className={styles.typing}>
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggested actions */}
      {suggestedActions.length > 0 && !loading && (
        <div className={styles.suggestions}>
          {suggestedActions.map((action) => (
            <button
              key={action}
              className={styles.suggestionChip}
              onClick={() => handleSend(action)}
            >
              {action}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className={styles.inputArea}>
        <textarea
          ref={inputRef}
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe the interaction, ask a question, or request an action…"
          rows={2}
          disabled={loading}
          aria-label="Chat input"
        />
        <button
          className={styles.sendBtn}
          onClick={() => handleSend()}
          disabled={!input.trim() || loading}
          aria-label="Send message"
        >
          {loading ? <Loader2 size={18} className={styles.spin} /> : <Send size={18} />}
        </button>
      </div>

      <p className={styles.disclaimer}>
        The AI agent uses LangGraph + Groq (gemma2-9b-it). Logs are saved to the database automatically.
      </p>
    </div>
  );
}
