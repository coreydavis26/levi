# LEVI — Live Event & Vulnerability Inspector

LEVI is a beginner-friendly cybersecurity dashboard that runs locally on your computer. This first version combines live, read-only details about the computer running LEVI with clearly marked sample security findings and events.

## Start LEVI

From this folder, start the local dashboard with:

```bash
.venv/bin/python app.py
```

Then open [http://127.0.0.1:8765](http://127.0.0.1:8765) in your browser. Stop the server with `Ctrl+C` in the terminal.

If you do not use the included virtual environment, Python 3.10 or newer can run the server directly:

```bash
python3 app.py
```

LEVI uses only Python's standard library; it does not need package installation. The server listens on the local computer only.

## What works now

- A responsive dashboard with System Overview, Network Reconnaissance, Vulnerability Scanner, Threat Assessment, Live Event Monitoring, Security Logs, and Field Reports sections.
- Live local system details: operating system, Python version, CPU count, disk space, and LEVI process uptime.
- Sample network observations, findings, events, and report content, all labeled **DEMO DATA**. These values are examples and do not describe your network.
- Periodic status refresh while the page is open.

This version does not scan networks, test vulnerabilities, or collect operating-system security events. Those integrations can be added later with explicit scope and suitable data sources.

## Project map

```text
app.py                 Local Python web server and read-only status API
analyzer/day1.py       First Python variables and data types exercise
data/demo_data.json    Clearly labeled example security data
static/css/styles.css  Dashboard colors, layout, and responsive styling
static/js/app.js       Navigation, charts, and live status refresh
static/images/         LEVI insignia image
templates/index.html   Dashboard page structure
```
