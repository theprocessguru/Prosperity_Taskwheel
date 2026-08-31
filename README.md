# Prosperity TaskWheel

**Personal visual planning for Steve Ball.**

A modern recreation of GoalEnforcer / the original TaskWheel idea: talk through a subject, see the structure outside your head.

## Product test

When you open it, you should be able to answer:

> What are we doing, where does everything belong, and what do we need to do next?

## This is / is not

| It is | It is not |
|---|---|
| Visual project & thought navigation | The AI inside the Prosperity App |
| Nested wheels (unlimited depth) | A public communication system |
| Status, dependencies, search | A resident-needs navigator / CRM / GHL |
| Personal tool for Steve | User profiles or conversation history |

AI speech → structure is a **later** layer. First the visual tool must work.

## Core experience

1. **Central subject** — e.g. The Prosperity Partnership  
2. **Connected items** around it — goals, sections, projects, tasks, ideas  
3. **Drill in** — every item can open as its own wheel  
4. **Navigate** — breadcrumb, Up, Whole picture  
5. **Reorganise** — drag onto another item to nest; or Move under… in the panel  
6. **Status** — Idea · To decide · Planned · In progress · Waiting · Complete · On hold  
7. **Fields** — title, description, notes, status, priority, due date, owner, links, attachment refs  
8. **Asana processes** — paste documented process/procedure URLs from Asana onto any item  
9. **Relationships** — parent/child, dependencies (blockers), related items  
10. **Search** — jump to any wheel, phrase, note, or Asana process title  
11. **What next** — ranked open work on the left  

Sample data loads with a Prosperity Partnership map matching the brief.

## Asana = documented work · TaskWheel = the picture

| System | Owns |
|---|---|
| **Asana** | Processes, procedures, playbooks, execution tasks |
| **TaskWheel** | Visual structure of what you’re building and where it belongs |

### How to link a process

1. In Asana, open the process/procedure task or project.  
2. Copy the browser URL.  
3. In TaskWheel, select the matching bubble.  
4. Under **Asana process & procedure**, paste the URL, name it, pick type (Process / Procedure / Project / Task / Template / Section).  
5. **Link Asana process** — bubble shows a pink **A** badge; the library list at the bottom indexes every link.

Open in Asana from the detail panel or the **Asana processes on this map** list. Click the title to jump back to the wheel item.

**Not yet:** live two-way sync or creating Asana tasks from the wheel (can come later). Linking is enough for “where is the documented process?”

## Run locally

```bash
cd ~/projects/Prosperity_Taskwheel
npm install
npm run dev
```

Data saves in the browser (`localStorage`). Clipboard and Hyperfocus too.

## Online

**Your working copy (Steve & Ayesha keypad):**  
https://app.taskwheel.com  

(GitHub Pages still exists at https://theprocessguru.github.io/Prosperity_Taskwheel/ until DNS is live.)

**Access:** number keypad on first open (session stays unlocked until you close the browser tab/window). Purchasers do **not** use this login.

### DNS (CNAME)

In the taskwheel.com DNS (same place the WordPress site is hosted), add:

| Type | Name | Points to |
|---|---|---|
| CNAME | `app` | `theprocessguru.github.io` |

Leave `taskwheel.com` itself on WordPress. Only the **app** subdomain goes to the tool.

Then in GitHub: repo **Settings → Pages → Custom domain** = `app.taskwheel.com` (and enable HTTPS).

> This is a personal privacy screen, not bank security. Prefer a private workflow for secrets; the site may be public on free GitHub Pages.

### Deploy once

```bash
gh auth login
cd ~/projects/Prosperity_Taskwheel
gh repo create Prosperity_Taskwheel --public --source=. --remote=origin --push
# Then: GitHub repo → Settings → Pages → Source: GitHub Actions
```

Pushes to `main` run `.github/workflows/deploy-pages.yml` and publish the site.

## Stack

React 19 · Vite · TypeScript · no backend (V1)

## Later (not V1)

- Voice: “Under the Prosperity Partnership, add the Blueprint…”
- Gap / duplicate / overdue analysis
- Sync (optional) — still personal, not public Prosperity AI
