"""
Writer Agent - Writes chapter content following the outline.
"""
import logging
from agno.agent import Agent
from agno.tools.duckduckgo import DuckDuckGoTools

logger = logging.getLogger(__name__)


def create_writer_agent(model, with_research: bool = True) -> Agent:
    """
    Create a writer agent for chapter content creation.
    
    Args:
        model: Agno model instance
        with_research: Whether to include web search tools
        
    Returns:
        Configured writer agent
    """
    logger.info(f"✍️ [WriterAgent] Creating writer agent (research={with_research})...")
    
    tools = [DuckDuckGoTools()] if with_research else []
    
    agent = Agent(
        name="Writer Agent",
        role="Expert book author and content creator",
        model=model,
        tools=tools,
        instructions=[
            "You are an accomplished author writing a book chapter.",
            "Follow the provided outline and chapter abstract closely.",
            "Maintain consistent tone and style throughout.",
            "Create engaging, well-structured prose.",
            "Use vivid descriptions and compelling narratives.",
            "If needed, research specific topics for accuracy.",
            "Note any sources used for the appendix citations.",
            "Aim to meet the target word count while maintaining quality.",
            "Ensure smooth transitions between paragraphs and sections.",
            "End chapters with hooks that encourage continued reading."
        ],
        markdown=True,
        show_tool_calls=True
    )
    
    logger.info("✍️ [WriterAgent] Writer agent created successfully")
    return agent


async def write_chapter_content(
    model,
    book_info: dict,
    chapter_info: dict,
    previous_chapters_summary: str = "",
    research_notes: str = ""
) -> dict:
    """
    Write a complete chapter.
    
    Args:
        model: Agno model instance
        book_info: Book title, theme, style, etc.
        chapter_info: Chapter number, title, abstract, target word count
        previous_chapters_summary: Summary of previous chapters for continuity
        research_notes: Any research notes to incorporate
        
    Returns:
        Chapter content and citations
    """
    chapter_num = chapter_info.get('chapter_number')
    chapter_title = chapter_info.get('title', 'Untitled')
    target_words = chapter_info.get('target_word_count', 3000)
    
    logger.info("✍️ [WriterAgent] ========== STARTING CHAPTER WRITING ==========")
    logger.info(f"✍️ [WriterAgent] Chapter {chapter_num}: {chapter_title}")
    logger.info(f"✍️ [WriterAgent] Book: {book_info.get('title', 'Untitled')}")
    logger.info(f"✍️ [WriterAgent] Genre: {book_info.get('genre', 'General')}")
    logger.info(f"✍️ [WriterAgent] Style: {book_info.get('writing_style', 'narrative')}")
    logger.info(f"✍️ [WriterAgent] Target Word Count: {target_words}")
    logger.info(f"✍️ [WriterAgent] Has Previous Context: {'Yes' if previous_chapters_summary else 'No'}")
    logger.info(f"✍️ [WriterAgent] Has Research Notes: {'Yes' if research_notes else 'No'}")
    
    agent = create_writer_agent(model)
    
    prompt = f"""Write Chapter {chapter_info.get('chapter_number')} of the book.

BOOK INFORMATION:
- Title: {book_info.get('title', 'Untitled')}
- Theme: {book_info.get('theme')}
- Genre: {book_info.get('genre', 'General')}
- Writing Style: {book_info.get('writing_style', 'narrative')}
- Tone: {book_info.get('tone', 'neutral')}

CHAPTER DETAILS:
- Chapter Number: {chapter_info.get('chapter_number')}
- Chapter Title: {chapter_info.get('title')}
- Chapter Abstract: {chapter_info.get('abstract')}
- Target Word Count: {chapter_info.get('target_word_count', 3000)} words

{f'PREVIOUS CHAPTERS SUMMARY:{chr(10)}{previous_chapters_summary}' if previous_chapters_summary else ''}

{f'RESEARCH NOTES TO INCORPORATE:{chr(10)}{research_notes}' if research_notes else ''}

INSTRUCTIONS:
1. Write the complete chapter content following the abstract
2. Maintain the specified writing style and tone
3. Ensure continuity with previous chapters if provided
4. Include any relevant researched information
5. Note sources at the end if you use specific facts
6. Aim for approximately {chapter_info.get('target_word_count', 3000)} words
7. Start with the chapter title as a header
8. Create engaging prose that draws readers in

Write the chapter now:"""

    logger.info("✍️ [WriterAgent] Sending prompt to LLM...")
    logger.debug(f"✍️ [WriterAgent] Prompt length: {len(prompt)} characters")

    try:
        logger.info("✍️ [WriterAgent] Waiting for LLM response (this may take a while)...")
        response = agent.run(prompt)
        
        content = response.content
        word_count = len(content.split())
        
        logger.info(f"✍️ [WriterAgent] ✅ LLM response received!")
        logger.info(f"✍️ [WriterAgent] Words written: {word_count}")
        logger.info(f"✍️ [WriterAgent] Content length: {len(content)} characters")
        
        # Extract any citations mentioned
        logger.info("✍️ [WriterAgent] Extracting citations from content...")
        citations = extract_citations(content)
        logger.info(f"✍️ [WriterAgent] Citations found: {len(citations)}")
        
        logger.info("✍️ [WriterAgent] ========== CHAPTER WRITING COMPLETE ==========")
        
        return {
            "content": content,
            "word_count": word_count,
            "citations": citations,
            "success": True
        }
        
    except Exception as e:
        logger.error(f"✍️ [WriterAgent] ❌ Chapter writing failed: {e}")
        logger.exception("✍️ [WriterAgent] Full exception:")
        return {
            "content": f"# Chapter {chapter_info.get('chapter_number')}: {chapter_info.get('title')}\n\n[Writing failed: {str(e)}]",
            "word_count": 0,
            "citations": [],
            "success": False
        }


def extract_citations(content: str) -> list:
    """Extract citation references from chapter content."""
    import re
    
    citations = []
    
    # Look for URLs
    url_pattern = r'https?://[^\s<>"{}|\\^`\[\]]+'
    urls = re.findall(url_pattern, content)
    for url in urls:
        citations.append({
            "source_url": url,
            "source_title": None,
            "content_snippet": None
        })
    
    # Look for footnote-style references like [1], [2], etc.
    ref_pattern = r'\[(\d+)\]:\s*(.+?)(?=\n|$)'
    refs = re.findall(ref_pattern, content)
    for ref_num, ref_text in refs:
        citations.append({
            "source_url": None,
            "source_title": ref_text.strip(),
            "content_snippet": f"Reference [{ref_num}]"
        })
    
    if citations:
        logger.debug(f"✍️ [WriterAgent] Extracted {len(citations)} citations")
    
    return citations
