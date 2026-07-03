import httpx
import json
import asyncio
from typing import AsyncGenerator, Optional
from core.config import settings


async def generate_text(
    prompt: str,
    model: Optional[str] = None,
    retries: Optional[int] = None
) -> str:
    """Generate text synchronously (waits for full response)."""
    model = model or settings.DEFAULT_MODEL
    retries = retries if retries is not None else settings.OLLAMA_RETRIES
    
    last_error = None
    for attempt in range(retries):
        try:
            async with httpx.AsyncClient(timeout=settings.OLLAMA_TIMEOUT) as client:
                response = await client.post(
                    f"{settings.OLLAMA_URL}/api/generate",
                    json={
                        "model": model,
                        "prompt": prompt,
                        "stream": False,
                        "options": {
                            "temperature": 0.3,
                            "top_p": 0.9,
                            "num_predict": 8192,
                            "num_ctx": 16384,
                        }
                    }
                )
                response.raise_for_status()
                data = response.json()
                text = data.get("response", "").strip()
                return clean_response(text)
                
        except httpx.TimeoutException:
            last_error = f"Timeout on attempt {attempt + 1}"
            await asyncio.sleep(2 ** attempt)
        except httpx.HTTPStatusError as e:
            last_error = f"HTTP {e.response.status_code}: {e.response.text}"
            break
        except Exception as e:
            last_error = str(e)
            await asyncio.sleep(2 ** attempt)
    
    raise RuntimeError(f"Generation failed after {retries} attempts. Last error: {last_error}")


async def stream_generate(
    prompt: str,
    model: Optional[str] = None
) -> AsyncGenerator[str, None]:
    """Stream text generation chunk by chunk."""
    model = model or settings.DEFAULT_MODEL
    
    try:
        async with httpx.AsyncClient(timeout=settings.OLLAMA_TIMEOUT) as client:
            async with client.stream(
                "POST",
                f"{settings.OLLAMA_URL}/api/generate",
                json={
                    "model": model,
                    "prompt": prompt,
                    "stream": True,
                    "options": {
                        "temperature": 0.3,
                        "top_p": 0.9,
                        "num_predict": 8192,
                        "num_ctx": 16384,
                    }
                }
            ) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if line.strip():
                        try:
                            chunk = json.loads(line)
                            token = chunk.get("response", "")
                            if token:
                                yield token
                            if chunk.get("done", False):
                                break
                        except json.JSONDecodeError:
                            continue
    except Exception as e:
        yield f"\n[Error: {str(e)}]"


def clean_response(text: str) -> str:
    """Remove LLM artifacts and ensure clean output."""
    if not text:
        return ""
    
    # Remove common LLM preambles
    preambles = [
        "Sure, here is", "Sure! Here is", "Here is the", "Here's the",
        "Certainly!", "Of course!", "Below is", "The following is",
        "I'll generate", "I will generate",
    ]
    for p in preambles:
        if text.startswith(p):
            # Find the actual content start
            idx = text.find("\n")
            if idx > 0:
                text = text[idx:].strip()
            break
    
    # Remove trailing meta-commentary
    endings_to_strip = [
        "Note:", "Please note:", "I hope", "Feel free to",
        "Let me know", "This completes"
    ]
    lines = text.split("\n")
    clean_lines = []
    for line in lines:
        if any(line.strip().startswith(end) for end in endings_to_strip):
            break
        clean_lines.append(line)
    
    return "\n".join(clean_lines).strip()