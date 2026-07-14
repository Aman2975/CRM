import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../redux/store';
import { submitChatMessage, addConversationMessage, Message } from '../redux/interactionSlice';

export default function ChatView() {
  const dispatch = useDispatch<AppDispatch>();
  const messages = useSelector((state: RootState) => state.interaction.conversation_messages);
  const loading = useSelector((state: RootState) => state.interaction.loadingStates.aiProcessing);
  const apiError = useSelector((state: RootState) => state.interaction.apiError);
  
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  // Track expanded rows in search tables: key is messageIndex, value is expanded interaction ID
  const [expandedRows, setExpandedRows] = useState<Record<number, number | null>>({});

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const text = input.trim();
    dispatch(addConversationMessage({ sender: 'user', text }));
    dispatch(submitChatMessage(text));
    setInput('');
  };

  const toggleExpandRow = (messageIndex: number, rowId: number) => {
    setExpandedRows(prev => ({
      ...prev,
      [messageIndex]: prev[messageIndex] === rowId ? null : rowId
    }));
  };

  const formatList = (val: any): string => {
    if (!val) return 'None';
    if (Array.isArray(val)) return val.join(', ');
    if (typeof val === 'string') {
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) return parsed.join(', ');
      } catch (e) {}
      return val.replace(/[\[\]\"']/g, '').trim();
    }
    return String(val);
  };

  // Render message body depending on intent and tool result formats
  const renderMessageContent = (msg: Message, msgIndex: number) => {
    const { intent, tool_result, text } = msg;

    // 1. Log or Edit Success Notifications
    if (tool_result && 
        (tool_result.database_operation === 'INSERT' || tool_result.database_operation === 'UPDATE') && 
        tool_result.status === 'success') {
      return (
        <div className="system-card success-notification">
          <div className="card-header-bar success">
            <span className="card-header-title">Database Operation Successful</span>
            <span className="card-header-badge success">{tool_result.database_operation}</span>
          </div>
          <p className="notification-message">{text}</p>
          <div className="notification-footer">
            <span>Tool: {tool_result.tool}</span>
            {tool_result.data?.id && <span>Record ID: {tool_result.data.id}</span>}
          </div>
        </div>
      );
    }

    // 2. Search History Result Table
    if (intent === 'search_interaction' && tool_result && tool_result.status === 'success') {
      const results = tool_result.data?.results || [];
      if (results.length === 0) {
        return (
          <div className="system-card info-notification">
            <p className="notification-message">No matching HCP interaction records were found in the system database.</p>
          </div>
        );
      }

      return (
        <div className="system-card history-container">
          <div className="card-header-bar info">
            <span className="card-header-title">HCP Interaction History</span>
            <span className="card-header-badge info">SELECT</span>
          </div>
          
          <div className="table-responsive">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Date</th>
                  <th>Doctor</th>
                  <th>Hospital</th>
                  <th>Medicine</th>
                  <th>Follow-up</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {results.map((res: any) => (
                  <React.Fragment key={res.id}>
                    <tr className={expandedRows[msgIndex] === res.id ? 'active-row' : ''}>
                      <td className="font-mono">{res.id}</td>
                      <td>{res.interaction_date || 'N/A'}</td>
                      <td className="font-semibold">{res.doctor_name || 'N/A'}</td>
                      <td>{res.hospital_name || 'N/A'}</td>
                      <td>{formatList(res.medicines_discussed)}</td>
                      <td>{res.follow_up_date || 'N/A'}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => toggleExpandRow(msgIndex, res.id)}
                          className="btn-table-view"
                        >
                          {expandedRows[msgIndex] === res.id ? 'Hide' : 'View'}
                        </button>
                      </td>
                    </tr>
                    {expandedRows[msgIndex] === res.id && (
                      <tr className="expanded-details-row">
                        <td colSpan={7}>
                          <div className="expanded-details-content">
                            <div className="grid-details">
                              <div>
                                <span className="details-label">Doctor Feedback</span>
                                <p className="details-value">{res.doctor_feedback || 'No feedback logged.'}</p>
                              </div>
                              <div>
                                <span className="details-label">Samples Given</span>
                                <p className="details-value">{formatList(res.samples_given)}</p>
                              </div>
                            </div>
                            <div style={{ marginTop: '10px' }}>
                              <span className="details-label">Visit Summary</span>
                              <p className="details-value">{res.summary || 'No summary available.'}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // 3. Visit Recommendations
    if (intent === 'recommendation' && tool_result && tool_result.status === 'success') {
      return (
        <div className="system-card recommendation-card">
          <div className="card-header-bar recommendation">
            <span className="card-header-title">Next-Visit Recommendation</span>
            <span className="card-header-badge recommendation">LLM</span>
          </div>
          <div className="recommendation-content">
            <p className="recommendation-text">{text}</p>
          </div>
        </div>
      );
    }

    // 4. Validation/Execution Errors
    if (tool_result && tool_result.status === 'error') {
      return (
        <div className="system-card error-notification">
          <div className="card-header-bar error">
            <span className="card-header-title">System Error</span>
            <span className="card-header-badge error">ERROR</span>
          </div>
          <p className="notification-message">{text}</p>
        </div>
      );
    }

    // 5. Default Normal Chat Response
    return (
      <div className="normal-chat-bubble">
        {text}
      </div>
    );
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <h2 className="panel-title">CRM Workspace Conversation</h2>
        <p className="panel-subtitle">Instruct the agent to log HCP visits, schedule dates, or query histories.</p>
      </div>

      <div className="chat-window">
        <div className="chat-history custom-scrollbar">
          {messages.length === 0 && (
            <div className="chat-welcome">
              <p className="welcome-title">Pharmaceutical CRM Conversation Portal</p>
              <p className="welcome-subtitle">
                Enter visit descriptions naturally to populate the profile, request next-visit guidelines, or lookup doctor records.
              </p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`chat-row ${msg.sender === 'user' ? 'user-align' : 'assistant-align'}`}
            >
              <div
                className={`chat-bubble-container ${
                  msg.sender === 'user' ? 'chat-bubble user' : 'chat-bubble assistant'
                }`}
              >
                {msg.sender === 'user' ? msg.text : renderMessageContent(msg, idx)}
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-row assistant-align">
              <div className="chat-bubble assistant processing-bubble">
                <span className="spinner-mini"></span>
                <span>Processing request...</span>
              </div>
            </div>
          )}

          {apiError && (
            <div className="chat-row assistant-align">
              <div className="system-card error-notification" style={{ maxWidth: '100%' }}>
                <div className="card-header-bar error">
                  <span className="card-header-title">Connection Error</span>
                </div>
                <p className="notification-message">Failed to connect: {apiError}</p>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleSend} className="chat-input-form">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe visit, search records, or request guidelines..."
            disabled={loading}
            className="chat-input"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn-send"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
