import json
import logging
import random
from typing import TypedDict, Dict, Any, List, Optional
from fastapi import HTTPException
import httpx
from langgraph.graph import StateGraph, END
from app.core.config import settings

logger = logging.getLogger("startup_validator")

class ValidatorState(TypedDict):
    title: str
    description: str
    industry: str
    target_audience: str
    competitors: str
    problem_statement: str
    solution_summary: str
    context: Optional[str]
    
    # Agent Outputs
    idea_analysis: Optional[Dict[str, Any]]
    market_research: Optional[Dict[str, Any]]
    swot_analysis: Optional[Dict[str, Any]]
    recommendations: Optional[Dict[str, Any]]
    validation_scores: Optional[Dict[str, Any]]
    overall_score: Optional[float]
    
    # Token metrics
    prompt_tokens: int
    completion_tokens: int

def parse_json_markdown(text: str) -> dict:
    """Extracts and parses JSON content from a text response that might contain markdown blocks."""
    text = text.strip()
    if text.startswith("```"):
        first_newline = text.find("\n")
        if first_newline != -1:
            text = text[first_newline:]
        if text.endswith("```"):
            text = text[:-3]
    text = text.strip()
    try:
        return json.loads(text)
    except Exception as e:
        logger.error(f"Failed to parse JSON response. Content: '{text}'. Error: {e}")
        return {}

async def call_openrouter(prompt: str, system_prompt: str = "You are an expert startup validation assistant.") -> tuple[str, int, int]:
    """Calls OpenRouter with fallback options and returns (content, prompt_tokens, completion_tokens)."""
    if not settings.OPENROUTER_API_KEY:
        return "Demo mode active", 0, 0
        
    models = [
        settings.DEFAULT_MODEL,
        "qwen/qwen3-32b:free",
        "meta-llama/llama-3.3-70b-instruct:free"
    ]
    
    headers = {
        "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:8000",
        "X-Title": "Startup Idea Validator Pro"
    }
    
    # Apply LangSmith header if API key exists
    if settings.LANGCHAIN_API_KEY:
        headers["X-Langchain-Session"] = "startup_validator_pro"
        
    payload = {
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.2
    }
    
    for model in models:
        payload["model"] = model
        try:
            logger.info(f"LangGraph Agent calling OpenRouter with model: {model}")
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers=headers,
                    json=payload
                )
                if response.status_code == 200:
                    data = response.json()
                    choices = data.get("choices", [])
                    if choices:
                        content = choices[0].get("message", {}).get("content", "")
                        usage = data.get("usage", {})
                        p_tok = usage.get("prompt_tokens", 0)
                        c_tok = usage.get("completion_tokens", 0)
                        return content, p_tok, c_tok
                else:
                    logger.warning(f"Model {model} failed with status {response.status_code}: {response.text}")
        except Exception as e:
            logger.error(f"Failed to communicate with model {model} due to exception: {e}")
            
    raise HTTPException(status_code=500, detail="All OpenRouter model endpoints failed.")

# ------------------ MOCK GENERATOR FOR DEMO MODE ------------------
def generate_mock_analysis(state: ValidatorState) -> ValidatorState:
    """Generates realistic structured business data without requiring API keys."""
    title = state["title"]
    desc = state["description"]
    ind = state["industry"]
    audience = state["target_audience"]
    problem = state["problem_statement"]
    solution = state["solution_summary"]
    
    random.seed(hash(title))
    
    scores = {
        "innovation": round(random.uniform(70, 95), 1),
        "feasibility": round(random.uniform(65, 88), 1),
        "market_potential": round(random.uniform(72, 94), 1),
        "scalability": round(random.uniform(68, 96), 1),
        "risk": round(random.uniform(30, 60), 1)
    }
    
    # overall_score calculation: (Innovation + Feasibility + Market Potential + Scalability + (100 - Risk)) / 5
    overall = (scores["innovation"] + scores["feasibility"] + scores["market_potential"] + scores["scalability"] + (100 - scores["risk"])) / 5.0
    overall = round(overall, 1)
    
    swot = {
        "strengths": [
            f"Highly tailored solution targeting underserved {audience} pain points.",
            "Efficient cost-structure leveraging local storage and open-source models.",
            f"Direct application of digital automation to standard {ind} workflows."
        ],
        "weaknesses": [
            f"Relies heavily on customer willingness to migrate from existing legacy systems.",
            "High dependency on initial marketing outreach to build trust in the {ind} space.",
            "Potential friction in early user onboarding and data upload stages."
        ],
        "opportunities": [
            f"Increasing interest in modern local-first software concepts.",
            f"Expand into neighboring niches within the broader {ind} market.",
            "Integrate predictive analytics features to add premium B2B utility."
        ],
        "threats": [
            "Fierce competition from well-established enterprise incumbents.",
            f"Fluctuating regional regulatory standards regarding database operations in {ind}.",
            "Low barrier to entry for other AI-powered wrappers."
        ]
    }
    
    mr = {
        "market_size": f"The total addressable market (TAM) for software tools in the {ind} sector is estimated at $8.4 Billion, growing at a 12.3% CAGR. The Serviceable Obtainable Market (SOM) for {audience} is initially scoped at $150 Million.",
        "target_pain_points": [
            "Inability to automate administrative tasks, resulting in high labor overhead.",
            "Complex compliance demands requiring expensive external consulting services.",
            "High user friction with current cloud-only software suites."
        ],
        "growth_drivers": [
            "Global shift towards decentralized and privacy-preserving data models.",
            f"Cost optimization mandates across {ind} organizations.",
            "Need for rapid, automated decision-making platforms."
        ],
        "barriers_to_entry": [
            "High data-migration hurdles for established enterprise clients.",
            "Complex regulatory certification protocols.",
            "Legacy client preference for manual audit logs."
        ]
    }
    
    recs = {
        "short_term_steps": [
            f"Build a clean MVP validating the core value proposition: '{solution[:60]}...'.",
            f"Conduct primary research interviews with at least 15 target users in the '{audience}' segment.",
            "Design an interactive pricing page to capture interest and gauge price tolerance."
        ],
        "medium_term_steps": [
            "Scale indexing pipelines by optimizing local vector retrieval parameters.",
            f"Forge relationships with micro-influencers and specialized channels in the {ind} field.",
            "Develop basic export features (CSV/JSON/PDF) for customer reporting."
        ],
        "pivot_scenarios": [
            "If B2B customer acquisition proves too slow, package the app as a developer API SDK.",
            "If offline compliance demands increase, bundle the backend into a distributable desktop bundle."
        ],
        "final_verdict": f"The project '{title}' represents a solid market opportunity in the '{ind}' industry. By directly tackling key pain points of '{audience}', it stands to capture significant early market share. With a validation score of {overall}/100, we recommend moving directly into MVP phase while closely monitoring acquisition costs."
    }
    
    ia = {
        "value_proposition": f"Providing '{audience}' with a highly automated, low-overhead platform that solves the issue of: '{problem[:100]}...'.",
        "uniqueness": "Local-first SQLite/ChromaDB stack yields massive cost savings compared to cloud-hosted vector solutions.",
        "market_fit_analysis": "Substantial market alignment, though a distinct content marketing engine will be vital to bypass established competitors."
    }
    
    state["validation_scores"] = scores
    state["overall_score"] = overall
    state["swot_analysis"] = swot
    state["market_research"] = mr
    state["recommendations"] = recs
    state["idea_analysis"] = ia
    state["prompt_tokens"] = 0
    state["completion_tokens"] = 0
    
    return state

# ------------------ AGENT GRAPH NODES ------------------

async def node_idea_analysis(state: ValidatorState) -> Dict[str, Any]:
    if not settings.OPENROUTER_API_KEY:
        # In demo mode, the first node handles all generation and routes straight to END
        return generate_mock_analysis(state)
        
    prompt = f"""
    Analyze the core value proposition, uniqueness, and market-fit for the following startup idea.
    Title: {state['title']}
    Description: {state['description']}
    Industry: {state['industry']}
    Target Audience: {state['target_audience']}
    Problem Statement: {state['problem_statement']}
    Solution Summary: {state['solution_summary']}
    
    RAG Context: {state.get('context', 'None available')}

    Output a JSON object ONLY with the following keys. Do not include markdown code block formatting (like ```json), just raw JSON:
    {{
      "value_proposition": "detailed value proposition analysis",
      "uniqueness": "uniqueness evaluation compared to competitors",
      "market_fit_analysis": "market-fit assessment"
    }}
    """
    content, p_tok, c_tok = await call_openrouter(prompt, "You are an expert Startup Valuation Agent.")
    parsed = parse_json_markdown(content)
    return {
        "idea_analysis": parsed,
        "prompt_tokens": p_tok,
        "completion_tokens": c_tok
    }

async def node_market_research(state: ValidatorState) -> Dict[str, Any]:
    prompt = f"""
    Conduct market research for the startup idea: "{state['title']}" in the {state['industry']} industry.
    Target Audience: {state['target_audience']}
    Problem: {state['problem_statement']}
    
    RAG Context: {state.get('context', 'None available')}

    Output a JSON object ONLY with the following keys. Do not include markdown code block formatting, just raw JSON:
    {{
      "market_size": "brief estimate of TAM/SAM and CAGR",
      "target_pain_points": ["pain point 1", "pain point 2", "pain point 3"],
      "growth_drivers": ["driver 1", "driver 2"],
      "barriers_to_entry": ["barrier 1", "barrier 2"]
    }}
    """
    content, p_tok, c_tok = await call_openrouter(prompt, "You are an expert Market Research Agent.")
    parsed = parse_json_markdown(content)
    return {
        "market_research": parsed,
        "prompt_tokens": state.get("prompt_tokens", 0) + p_tok,
        "completion_tokens": state.get("completion_tokens", 0) + c_tok
    }

async def node_swot_analysis(state: ValidatorState) -> Dict[str, Any]:
    prompt = f"""
    Perform a SWOT analysis for the startup idea: "{state['title']}".
    Description: {state['description']}
    Competitors: {state['competitors']}
    
    RAG Context: {state.get('context', 'None available')}

    Output a JSON object ONLY with the following keys. Do not include markdown code block formatting, just raw JSON:
    {{
      "strengths": ["strength 1", "strength 2", "strength 3"],
      "weaknesses": ["weakness 1", "weakness 2", "weakness 3"],
      "opportunities": ["opportunity 1", "opportunity 2", "opportunity 3"],
      "threats": ["threat 1", "threat 2", "threat 3"]
    }}
    """
    content, p_tok, c_tok = await call_openrouter(prompt, "You are an expert SWOT Analyst.")
    parsed = parse_json_markdown(content)
    return {
        "swot_analysis": parsed,
        "prompt_tokens": state.get("prompt_tokens", 0) + p_tok,
        "completion_tokens": state.get("completion_tokens", 0) + c_tok
    }

async def node_recommendation(state: ValidatorState) -> Dict[str, Any]:
    prompt = f"""
    Provide recommendations and a final verdict for the startup idea: "{state['title']}".
    SWOT Results: {json.dumps(state.get('swot_analysis', {}))}
    Market Research Results: {json.dumps(state.get('market_research', {}))}
    
    RAG Context: {state.get('context', 'None available')}

    Output a JSON object ONLY with the following keys. Do not include markdown code block formatting, just raw JSON:
    {{
      "short_term_steps": ["step 1 (0-3m)", "step 2", "step 3"],
      "medium_term_steps": ["step 1 (3-12m)", "step 2"],
      "pivot_scenarios": ["pivot scenario 1", "pivot scenario 2"],
      "final_verdict": "investor-style expert verdict summary"
    }}
    """
    content, p_tok, c_tok = await call_openrouter(prompt, "You are an expert Startup Advisor.")
    parsed = parse_json_markdown(content)
    return {
        "recommendations": parsed,
        "prompt_tokens": state.get("prompt_tokens", 0) + p_tok,
        "completion_tokens": state.get("completion_tokens", 0) + c_tok
    }

async def node_validation_score(state: ValidatorState) -> Dict[str, Any]:
    prompt = f"""
    Assign validation scores (from 0 to 100) for the startup idea: "{state['title']}".
    Description: {state['description']}
    Idea Analysis: {json.dumps(state.get('idea_analysis', {}))}
    Market Research: {json.dumps(state.get('market_research', {}))}
    SWOT: {json.dumps(state.get('swot_analysis', {}))}
    
    RAG Context: {state.get('context', 'None available')}

    Output a JSON object ONLY with the following keys. Do not include markdown code block formatting, just raw JSON:
    {{
      "innovation": 85.0,
      "feasibility": 70.0,
      "market_potential": 80.0,
      "scalability": 90.0,
      "risk": 40.0
    }}
    
    Note: The values must be floats or ints between 0 and 100.
    """
    content, p_tok, c_tok = await call_openrouter(prompt, "You are an expert Startup Scoring Agent.")
    scores = parse_json_markdown(content)
    
    # Calculate overall validation score
    # overall_score = (innovation + feasibility + market_potential + scalability + (100 - risk)) / 5
    try:
        innovation = float(scores.get("innovation", 50.0))
        feasibility = float(scores.get("feasibility", 50.0))
        market_potential = float(scores.get("market_potential", 50.0))
        scalability = float(scores.get("scalability", 50.0))
        risk = float(scores.get("risk", 50.0))
        
        overall_score = round((innovation + feasibility + market_potential + scalability + (100.0 - risk)) / 5.0, 1)
    except Exception:
        overall_score = 50.0
        
    return {
        "validation_scores": scores,
        "overall_score": overall_score,
        "prompt_tokens": state.get("prompt_tokens", 0) + p_tok,
        "completion_tokens": state.get("completion_tokens", 0) + c_tok
    }

# ------------------ WORKFLOW GRAPH DEFINITION ------------------

def is_demo_mode(state: ValidatorState) -> str:
    if not settings.OPENROUTER_API_KEY:
        return "demo"
    return "api"

workflow = StateGraph(ValidatorState)

# Add Nodes
workflow.add_node("idea_analysis", node_idea_analysis)
workflow.add_node("market_research", node_market_research)
workflow.add_node("swot_analysis", node_swot_analysis)
workflow.add_node("recommendation", node_recommendation)
workflow.add_node("validation_score", node_validation_score)

# Set Entrypoint
workflow.set_entry_point("idea_analysis")

# Conditional Router: If Demo Mode is active, skip directly to the end from the first node.
# Since node_idea_analysis runs generate_mock_analysis in demo mode, we can exit early.
workflow.add_conditional_edges(
    "idea_analysis",
    is_demo_mode,
    {
        "demo": END,
        "api": "market_research"
    }
)

# Connect nodes for LLM workflow
workflow.add_edge("market_research", "swot_analysis")
workflow.add_edge("swot_analysis", "recommendation")
workflow.add_edge("recommendation", "validation_score")
workflow.add_edge("validation_score", END)

# Compile graph
compiled_workflow = workflow.compile()

async def run_validation_workflow(inputs: Dict[str, Any]) -> Dict[str, Any]:
    """Runs the compiled LangGraph workflow with the provided startup details."""
    state_input = {
        "title": inputs.get("title", ""),
        "description": inputs.get("description", ""),
        "industry": inputs.get("industry", ""),
        "target_audience": inputs.get("target_audience", ""),
        "competitors": inputs.get("competitors", ""),
        "problem_statement": inputs.get("problem_statement", ""),
        "solution_summary": inputs.get("solution_summary", ""),
        "context": inputs.get("context", ""),
        "idea_analysis": None,
        "market_research": None,
        "swot_analysis": None,
        "recommendations": None,
        "validation_scores": None,
        "overall_score": None,
        "prompt_tokens": 0,
        "completion_tokens": 0
    }
    
    logger.info("Executing LangGraph startup validation workflow.")
    final_state = await compiled_workflow.ainvoke(state_input)
    return final_state
