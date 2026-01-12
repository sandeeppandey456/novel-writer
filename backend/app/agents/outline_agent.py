"""
Outline Agent - Creates book structure and table of contents.
"""
import logging
import json
from agno.agent import Agent

logger = logging.getLogger(__name__)


def create_outline_agent(model) -> Agent:
    """
    Create an outline agent for book structure planning.
    
    Args:
        model: Agno model instance
        
    Returns:
        Configured outline agent
    """
    logger.info("📝 [OutlineAgent] Creating outline agent...")
    
    agent = Agent(
        name="Outline Agent",
        role="Expert book outline and structure planner",
        model=model,
        instructions=[
            "You are an expert book editor and structure planner.",
            "Create compelling book outlines that engage readers.",
            "Design chapter structures that flow naturally.",
            "Consider pacing, narrative arc, and reader engagement.",
            "Provide clear abstracts that capture each chapter's essence.",
            "Suggest appropriate chapter lengths based on content complexity.",
            "Ensure the overall structure serves the book's theme and purpose."
        ],
        markdown=True
    )
    
    logger.info("📝 [OutlineAgent] Outline agent created successfully")
    return agent


async def generate_outline(model, project_info: dict) -> dict:
    """
    Generate a book outline based on project information.
    
    Args:
        model: Agno model instance
        project_info: Dict with theme, genre, num_chapters, etc.
        
    Returns:
        Book outline with title, abstract, and table of contents
    """
    logger.info("📝 [OutlineAgent] ========== STARTING OUTLINE GENERATION ==========")
    logger.info(f"📝 [OutlineAgent] Theme: {project_info.get('theme', 'Unknown')[:100]}...")
    logger.info(f"📝 [OutlineAgent] Genre: {project_info.get('genre', 'General Fiction')}")
    logger.info(f"📝 [OutlineAgent] Target Audience: {project_info.get('target_audience', 'General readers')}")
    logger.info(f"📝 [OutlineAgent] Number of Chapters: {project_info.get('num_chapters', 10)}")
    logger.info(f"📝 [OutlineAgent] Words per Chapter: {project_info.get('chapter_word_count', 3000)}")
    
    agent = create_outline_agent(model)
    
    prompt = f"""Create a comprehensive book outline for the following:

Theme/Concept: {project_info.get('theme')}
Genre: {project_info.get('genre', 'General Fiction')}
Target Audience: {project_info.get('target_audience', 'General readers')}
Writing Style: {project_info.get('writing_style', 'narrative')}
Tone: {project_info.get('tone', 'neutral')}
Number of Chapters: {project_info.get('num_chapters', 10)}
Target Words per Chapter: {project_info.get('chapter_word_count', 3000)}

Please provide the outline in the following JSON format:
{{
    "book_title": "Suggested title for the book",
    "abstract": "A compelling 2-3 paragraph abstract/summary of the entire book",
    "table_of_contents": [
        {{
            "chapter_number": 1,
            "title": "Chapter title",
            "abstract": "Brief description of what this chapter covers",
            "target_word_count": 3000
        }},
        ...
    ]
}}

Make sure:
1. The title is compelling and fits the theme
2. The abstract captures the essence of the book
3. Each chapter has a clear purpose and flows into the next
4. Chapter abstracts are detailed enough to guide writing
5. Word counts are appropriate for the content

Return ONLY the JSON, no additional text."""

    logger.info("📝 [OutlineAgent] Sending prompt to LLM...")
    logger.debug(f"📝 [OutlineAgent] Prompt length: {len(prompt)} characters")

    try:
        logger.info("📝 [OutlineAgent] Waiting for LLM response...")
        response = agent.run(prompt)
        
        logger.info("📝 [OutlineAgent] LLM response received!")
        logger.debug(f"📝 [OutlineAgent] Response length: {len(response.content)} characters")
        
        # Parse the JSON from response
        content = response.content
        
        # Try to extract JSON from the response
        logger.info("📝 [OutlineAgent] Parsing JSON from response...")
        outline = extract_json_from_response(content)
        
        if outline:
            book_title = outline.get("book_title", "Untitled")
            num_chapters_generated = len(outline.get("table_of_contents", []))
            logger.info(f"📝 [OutlineAgent] ✅ Outline generated successfully!")
            logger.info(f"📝 [OutlineAgent] Book Title: {book_title}")
            logger.info(f"📝 [OutlineAgent] Chapters Generated: {num_chapters_generated}")
            logger.info("📝 [OutlineAgent] ========== OUTLINE GENERATION COMPLETE ==========")
            return outline
        else:
            logger.error("📝 [OutlineAgent] ❌ Failed to parse outline JSON, using fallback")
            return create_fallback_outline(project_info)
            
    except Exception as e:
        logger.error(f"📝 [OutlineAgent] ❌ Outline generation failed: {e}")
        logger.exception("📝 [OutlineAgent] Full exception:")
        return create_fallback_outline(project_info)


def extract_json_from_response(content: str) -> dict:
    """Extract JSON from agent response."""
    import re
    
    logger.debug("📝 [OutlineAgent] Attempting to extract JSON from response...")
    
    # Try to find JSON block in markdown code blocks
    json_match = re.search(r'```(?:json)?\s*(\{[\s\S]*?\})\s*```', content)
    if json_match:
        try:
            result = json.loads(json_match.group(1))
            logger.debug("📝 [OutlineAgent] Found JSON in markdown code block")
            return result
        except json.JSONDecodeError:
            pass
    
    # Try to parse the entire content as JSON
    try:
        result = json.loads(content)
        logger.debug("📝 [OutlineAgent] Parsed entire content as JSON")
        return result
    except json.JSONDecodeError:
        pass
    
    # Try to find JSON object in the content
    json_match = re.search(r'\{[\s\S]*"book_title"[\s\S]*\}', content)
    if json_match:
        try:
            result = json.loads(json_match.group(0))
            logger.debug("📝 [OutlineAgent] Found JSON object in content")
            return result
        except json.JSONDecodeError:
            pass
    
    logger.warning("📝 [OutlineAgent] Could not extract valid JSON from response")
    return None


def create_fallback_outline(project_info: dict) -> dict:
    """Create a simple fallback outline if generation fails."""
    num_chapters = project_info.get('num_chapters', 10)
    word_count = project_info.get('chapter_word_count', 3000)
    
    logger.warning(f"📝 [OutlineAgent] Creating fallback outline with {num_chapters} chapters")
    
    return {
        "book_title": f"Untitled Book on {project_info.get('theme', 'Unknown Theme')[:50]}",
        "abstract": f"A book exploring: {project_info.get('theme', 'the given theme')}",
        "table_of_contents": [
            {
                "chapter_number": i + 1,
                "title": f"Chapter {i + 1}",
                "abstract": f"Chapter {i + 1} content",
                "target_word_count": word_count
            }
            for i in range(num_chapters)
        ]
    }
