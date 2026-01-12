"""
Editor Agent - Refines chapters based on user feedback.
"""
import logging
from agno.agent import Agent

logger = logging.getLogger(__name__)


def create_editor_agent(model) -> Agent:
    """
    Create an editor agent for chapter refinement.
    
    Args:
        model: Agno model instance
        
    Returns:
        Configured editor agent
    """
    logger.info("📖 [EditorAgent] Creating editor agent...")
    
    agent = Agent(
        name="Editor Agent",
        role="Expert book editor and writing refinement specialist",
        model=model,
        instructions=[
            "You are an experienced book editor improving chapter content.",
            "Carefully read and understand the feedback provided.",
            "Make targeted improvements based on specific feedback.",
            "Preserve the original voice and style of the writing.",
            "Maintain narrative continuity with other chapters.",
            "Improve prose quality, clarity, and engagement.",
            "Fix any grammatical or stylistic issues.",
            "Ensure the refined version is complete and polished.",
            "Do not remove important content unless specifically requested.",
            "Preserve any citation references in the text."
        ],
        markdown=True
    )
    
    logger.info("📖 [EditorAgent] Editor agent created successfully")
    return agent


async def refine_chapter_with_feedback(
    model,
    chapter_content: str,
    chapter_info: dict,
    feedback_items: list,
    book_info: dict
) -> dict:
    """
    Refine a chapter based on user feedback.
    
    Args:
        model: Agno model instance
        chapter_content: Current chapter content
        chapter_info: Chapter metadata
        feedback_items: List of feedback strings
        book_info: Book metadata for context
        
    Returns:
        Refined chapter content
    """
    chapter_num = chapter_info.get('chapter_number')
    chapter_title = chapter_info.get('title', 'Untitled')
    
    logger.info("📖 [EditorAgent] ========== STARTING CHAPTER REFINEMENT ==========")
    logger.info(f"📖 [EditorAgent] Chapter {chapter_num}: {chapter_title}")
    logger.info(f"📖 [EditorAgent] Book: {book_info.get('title', 'Untitled')}")
    logger.info(f"📖 [EditorAgent] Original content length: {len(chapter_content)} characters")
    logger.info(f"📖 [EditorAgent] Original word count: {len(chapter_content.split())}")
    logger.info(f"📖 [EditorAgent] Feedback items to address: {len(feedback_items)}")
    
    for i, fb in enumerate(feedback_items, 1):
        logger.info(f"📖 [EditorAgent] Feedback {i}: {fb[:100]}...")
    
    agent = create_editor_agent(model)
    
    feedback_text = "\n".join([f"- {fb}" for fb in feedback_items])
    
    prompt = f"""Refine the following chapter based on the feedback provided.

BOOK CONTEXT:
- Title: {book_info.get('title', 'Untitled')}
- Genre: {book_info.get('genre', 'General')}
- Writing Style: {book_info.get('writing_style', 'narrative')}
- Tone: {book_info.get('tone', 'neutral')}

CHAPTER INFORMATION:
- Chapter {chapter_info.get('chapter_number')}: {chapter_info.get('title')}

CURRENT CHAPTER CONTENT:
{chapter_content}

USER FEEDBACK TO ADDRESS:
{feedback_text}

INSTRUCTIONS:
1. Carefully read each feedback item
2. Make appropriate changes to address the feedback
3. Maintain the overall structure and flow
4. Preserve the writing style and tone
5. Keep any citation references intact
6. Return the complete refined chapter

Provide the refined chapter content now:"""

    logger.info("📖 [EditorAgent] Sending prompt to LLM for refinement...")
    logger.debug(f"📖 [EditorAgent] Prompt length: {len(prompt)} characters")

    try:
        logger.info("📖 [EditorAgent] Waiting for LLM response...")
        response = agent.run(prompt)
        
        content = response.content
        word_count = len(content.split())
        
        logger.info(f"📖 [EditorAgent] ✅ Refinement complete!")
        logger.info(f"📖 [EditorAgent] New word count: {word_count}")
        logger.info(f"📖 [EditorAgent] New content length: {len(content)} characters")
        logger.info(f"📖 [EditorAgent] Feedback addressed: {len(feedback_items)}")
        logger.info("📖 [EditorAgent] ========== CHAPTER REFINEMENT COMPLETE ==========")
        
        return {
            "content": content,
            "word_count": word_count,
            "success": True,
            "feedback_addressed": len(feedback_items)
        }
        
    except Exception as e:
        logger.error(f"📖 [EditorAgent] ❌ Chapter refinement failed: {e}")
        logger.exception("📖 [EditorAgent] Full exception:")
        return {
            "content": chapter_content,  # Return original on failure
            "word_count": len(chapter_content.split()),
            "success": False,
            "error": str(e)
        }


async def proofread_chapter(model, chapter_content: str) -> dict:
    """
    Proofread a chapter for grammar, spelling, and style issues.
    
    Args:
        model: Agno model instance
        chapter_content: Chapter content to proofread
        
    Returns:
        Proofread content and list of changes
    """
    logger.info("📖 [EditorAgent] ========== STARTING PROOFREADING ==========")
    logger.info(f"📖 [EditorAgent] Content length: {len(chapter_content)} characters")
    
    agent = create_editor_agent(model)
    
    prompt = f"""Proofread the following chapter content and fix any issues:

{chapter_content}

INSTRUCTIONS:
1. Fix grammatical errors
2. Correct spelling mistakes
3. Improve awkward phrasing
4. Ensure consistent style
5. Do NOT change the meaning or add new content
6. Preserve all citations and references

Return the proofread chapter:"""

    logger.info("📖 [EditorAgent] Sending content for proofreading...")

    try:
        response = agent.run(prompt)
        
        logger.info("📖 [EditorAgent] ✅ Proofreading complete!")
        logger.info("📖 [EditorAgent] ========== PROOFREADING COMPLETE ==========")
        
        return {
            "content": response.content,
            "success": True
        }
        
    except Exception as e:
        logger.error(f"📖 [EditorAgent] ❌ Proofreading failed: {e}")
        logger.exception("📖 [EditorAgent] Full exception:")
        return {
            "content": chapter_content,
            "success": False,
            "error": str(e)
        }
