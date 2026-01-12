"""
Research Agent - Searches the web for information related to book topics.
"""
import logging
from agno.agent import Agent
from agno.tools.duckduckgo import DuckDuckGoTools

logger = logging.getLogger(__name__)


def create_research_agent(model) -> Agent:
    """
    Create a research agent with web search capabilities.
    
    Args:
        model: Agno model instance (from ModelManager)
        
    Returns:
        Configured research agent
    """
    return Agent(
        name="Research Agent",
        role="Expert researcher for book content",
        model=model,
        tools=[DuckDuckGoTools()],
        instructions=[
            "You are an expert researcher helping to write a book.",
            "Search for accurate, relevant information about the given topic.",
            "Collect facts, statistics, and background information.",
            "Always note the source of information for citations.",
            "Summarize findings in a clear, organized manner.",
            "Focus on credible sources and verified information.",
            "If a topic is controversial, present multiple perspectives."
        ],
        markdown=True,
        show_tool_calls=True
    )


async def research_topic(model, topic: str, context: str = "") -> dict:
    """
    Research a specific topic for the book.
    
    Args:
        model: Agno model instance
        topic: Topic to research
        context: Additional context (book theme, chapter, etc.)
        
    Returns:
        Research results with sources
    """
    agent = create_research_agent(model)
    
    prompt = f"""Research the following topic for a book:

Topic: {topic}

{f'Context: {context}' if context else ''}

Please provide:
1. Key facts and information about this topic
2. Interesting details that could enhance the narrative
3. Any historical or cultural context
4. Sources you found (URLs if available)

Format your response as structured information that can be used for writing."""

    try:
        response = agent.run(prompt)
        
        # Extract content and sources
        return {
            "topic": topic,
            "content": response.content,
            "sources": extract_sources_from_response(response.content)
        }
    except Exception as e:
        logger.error(f"Research failed for topic '{topic}': {e}")
        return {
            "topic": topic,
            "content": f"Research failed: {str(e)}",
            "sources": []
        }


def extract_sources_from_response(content: str) -> list:
    """Extract source URLs from research response."""
    import re
    
    # Find URLs in the content
    url_pattern = r'https?://[^\s<>"{}|\\^`\[\]]+'
    urls = re.findall(url_pattern, content)
    
    return [{"url": url, "title": None} for url in urls]
