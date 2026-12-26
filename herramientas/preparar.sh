#!/bin/bash
# Deja listas las pruebas al abrir una sesión de Claude Code en la nube. En una computadora no hace nada.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
python3 -c "import playwright, PIL" 2>/dev/null || pip install -q -r pruebas/requirements.txt 2>/dev/null || pip install -q --break-system-packages -r pruebas/requirements.txt
[ -x "$CHROME_PATH" ] || python3 -m playwright install chromium >/dev/null 2>&1
python3 -c "import playwright" 2>/dev/null && echo "Pruebas listas: python3 pruebas/todo.py rapido" || echo "No se pudo instalar Playwright: las pruebas no van a correr. La página sí se puede construir."
exit 0
