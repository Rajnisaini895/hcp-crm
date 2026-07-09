"""
LangGraph agent graph for the HCP CRM assistant.

Architecture (ReAct):
  User message
      ↓
  [agent node]  ← LLM with bound tools decides which tool(s) to call
      ↓ (if tool_calls present)
  [tools node]  ← executes tools, appends ToolMessage results
      ↓
  [agent node]  ← LLM sees results, decides to respond or call more tools
      ↓ (no more tool_calls)
  Final response

Compatible with LangGraph ≥ 0.2 / 1.x
"""

import os
from typing import Annotated, Sequence, TypedDict

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, AIMessage
from langchain_groq import ChatGroq
from langgraph.graph import END, StateGraph, MessagesState
from langgraph.prebuilt import ToolNode, tools_condition
from sqlalchemy.orm import Session

from agent.prompts import SYSTEM_PROMPT
from agent.tools import build_tools


# ─────────────────────────────────────────────
# Graph factory
# ─────────────────────────────────────────────

def build_agent_graph(db: Session):
    """
    Build and compile the LangGraph ReAct agent.
    Uses MessagesState (built-in) — no custom state class needed in LangGraph 1.x.
    """
    tools = build_tools(db)

    # Primary model: gemma2-9b-it via Groq
    llm = ChatGroq(
        api_key=os.getenv("GROQ_API_KEY"),
        model="gemma2-9b-it",
        temperature=0.3,
        max_tokens=1024,
    )
    llm_with_tools = llm.bind_tools(tools)

    tool_node = ToolNode(tools)

    # ── Agent node ──────────────────────────────────────────────────────────
    def agent_node(state: MessagesState) -> dict:
        """Prepend system prompt and invoke the LLM."""
        messages = [SystemMessage(content=SYSTEM_PROMPT)] + state["messages"]
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}

    # ── Build graph ──────────────────────────────────────────────────────────
    graph = StateGraph(MessagesState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", tool_node)

    graph.set_entry_point("agent")
    # tools_condition: routes to "tools" if last message has tool_calls, else END
    graph.add_conditional_edges("agent", tools_condition)
    graph.add_edge("tools", "agent")

    return graph.compile()


# ─────────────────────────────────────────────
# Invoke helper
# ─────────────────────────────────────────────

def run_agent(
    user_message: str,
    conversation_history: list,
    db: Session,
    hcp_id: int = None,
    rep_name: str = "Field Rep",
) -> dict:
    """
    Entry point called by the FastAPI router.
    """
    graph = build_agent_graph(db)

    # Build initial message list from conversation history
    messages: list[BaseMessage] = []
    for msg in conversation_history:
        if msg["role"] == "user":
            messages.append(HumanMessage(content=msg["content"]))
        elif msg["role"] == "assistant":
            messages.append(AIMessage(content=msg["content"]))

    # Inject rep/HCP context into the current user message
    context_prefix = f"[Rep: {rep_name}"
    if hcp_id:
        context_prefix += f" | Active HCP ID: {hcp_id}"
    context_prefix += "] "

    messages.append(HumanMessage(content=context_prefix + user_message))

    # Run the graph
    final_state = graph.invoke({"messages": messages})

    # Extract the last AI response
    last_message = final_state["messages"][-1]
    response_text = (
        last_message.content
        if hasattr(last_message, "content") and last_message.content
        else "I've processed your request."
    )

    # Collect tool calls made during this run for UI transparency
    tool_calls_made = []
    for msg in final_state["messages"]:
        if hasattr(msg, "tool_calls") and msg.tool_calls:
            for tc in msg.tool_calls:
                # LangGraph 1.x tool_calls are dicts with 'name' and 'args'
                tool_calls_made.append({
                    "tool": tc.get("name", "unknown") if isinstance(tc, dict) else getattr(tc, "name", "unknown"),
                    "args": tc.get("args", {}) if isinstance(tc, dict) else getattr(tc, "args", {}),
                })

    return {
        "response": response_text,
        "tool_calls": tool_calls_made,
    }
