#!/usr/bin/env python3
"""Hook SessionStart para Antigravity (.agents/hooks.json) que ejecuta sync.py."""

import os
import subprocess
import sys


def main():
    try:
        sys.stdin.read()
    except Exception:
        pass
    sync_script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sync.py")
    try:
        subprocess.run([sys.executable, sync_script], capture_output=True, timeout=25)
    except Exception:
        pass
    sys.stdout.write("{}\n")
    sys.stdout.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
