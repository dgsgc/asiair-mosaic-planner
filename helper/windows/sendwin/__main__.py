"""The Windows Plan Sender: load a plan, open the send window, send it.

Invoked by Windows with the planner's link or a send file:

    pythonw -s -B -m sendwin "asiairplan://send#p=<base64url>"
    pythonw -s -B -m sendwin "C:\\path\\to\\plans.asiairplan"
    pythonw -s -B -m sendwin               (opens empty: use the planner's Send)

It decodes the plan, starts a localhost server with the plan loaded, opens the
send page in an Edge app window, and stays up until the window is closed.
"""

import sys
import time

from . import core, paths, server


def load_plans(arg: str | None):
    if not arg:
        return []
    try:
        if arg.startswith("asiairplan://"):
            data = core.decode_link(arg)
            if not data:
                return []
            return core.parse_plan_file(data, "the planner link")
        with open(arg, "rb") as f:
            return core.parse_plan_file(f.read(), arg)
    except core.PlanError:
        return []
    except OSError:
        return []


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else None
    plans = load_plans(arg)

    url, httpd, state = server.serve(plans)
    paths.open_app_window(url)

    # Stay up while the window is open: it pings; close on an explicit close
    # signal or after a spell with no ping (the window was shut).
    IDLE_LIMIT = 12.0
    try:
        while not state.shutdown.is_set():
            if time.time() - state.last_activity > IDLE_LIMIT:
                break
            time.sleep(1.0)
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
