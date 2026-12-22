# IntervAI Backend — Dev Server Launcher
# Run this instead of plain `uvicorn app.main:app --reload`
# --loop asyncio fixes the Windows KeyboardInterrupt crash in reload mode

.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --loop asyncio
