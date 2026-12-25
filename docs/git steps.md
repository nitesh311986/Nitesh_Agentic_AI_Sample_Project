# Git and GitHub Actions Steps

How this project was pushed to GitHub, how the Playwright CI/CD pipeline works, and where to find its results.

- **Repository:** https://github.com/nitesh311986/Nitesh_Agentic_AI_Sample_Project
- **Pipeline file:** `.github/workflows/playwright.yml`
- **Pipeline runs:** https://github.com/nitesh311986/Nitesh_Agentic_AI_Sample_Project/actions

## 1. The process

```
Change code locally
   -> git add, git commit
   -> git push origin main
        -> GitHub sees a push to main and starts the workflow
             -> Fresh Ubuntu machine: checkout, install Node, packages, Chromium
             -> Run all Playwright tests
             -> Upload the HTML report as an artifact (pass or fail)
   -> Open the Actions tab: green = all passed, red = something failed
```

## 2. Git steps

### First-time setup (already done)

This project was cloned from another repository, so its `origin` pointed there. The old remote was renamed and the new one added:

```bash
git remote rename origin upstream
git remote add origin https://github.com/nitesh311986/Nitesh_Agentic_AI_Sample_Project.git
git push -u origin main
```

| Remote | Points to | Used for |
|---|---|---|
| `origin` | Your repository | Everyday push and pull |
| `upstream` | `rahulshettyacademy/eventhub` | Getting updates from the original project |

### Every day

```bash
git status                  # What changed?
git add <file>              # Choose the changes to commit
git commit -m "message"     # Save them locally
git push                    # Send them to GitHub, which starts the pipeline
```

| Command | What it does |
|---|---|
| `git remote -v` | Lists the remotes and their URLs |
| `git push -u origin main` | Pushes `main` and remembers the target, so later `git push` is enough |
| `git pull` | Gets the latest commits from GitHub |
| `git log --oneline` | Lists commits, one per line |

Files listed in `.gitignore` are never pushed: `node_modules/`, `.env` files, `playwright-report/`, `test-results/` and `.claude/worktrees/`. The repository is public, so never commit real passwords or keys.

## 3. What the .yml files are for

A `.yml` (YAML) file is a text file of settings, structured by indentation (spaces, never tabs). GitHub runs any workflow file it finds in `.github/workflows/`. Keeping the pipeline in a file means it is versioned and reviewed with the code, and every run follows the same steps.

| File | Starts when | Use case |
|---|---|---|
| `playwright.yml` | Push to `main`, or manually | Runs all Playwright tests and uploads the HTML report |
| `ci.yml` | Pull request to `main`, manually, or called by `deploy.yml` | Checks the backend, frontend and database schema |
| `deploy.yml` | Push to `main`, or manually | Deploys to the original project's server. **Skipped in this repository**, which has no server or secrets |

In `ci.yml`, the "Schema Drift Check" job needs server secrets (`SERVER_HOST`, `SERVER_USER`, `SERVER_SSH_KEY`). Without them it fails on pull requests in this repository.

## 4. Hierarchy of a workflow file

```
Workflow                  playwright.yml
├── name                  Title shown in the Actions tab
├── on                    Events that start it
├── permissions           What the job may do in the repository
├── concurrency           What happens when runs overlap
├── env                   Variables shared by all jobs
└── jobs
    └── playwright        One job = one fresh machine
        ├── runs-on       Type of machine
        ├── timeout-minutes
        └── steps         Run in order, top to bottom
            ├── uses      Runs a ready-made action
            └── run       Runs a terminal command
```

A workflow contains jobs, and a job contains steps. Jobs run in parallel unless one `needs` another. If a step fails, the later steps are skipped unless their `if` condition says otherwise.

## 5. playwright.yml explained

### Settings

| Key | Meaning |
|---|---|
| `on: push: branches: [main]` | Run when code is pushed to `main`. Merging a pull request also counts as a push |
| `workflow_dispatch` | Adds a "Run workflow" button for manual runs |
| `permissions: contents: read` | The job can read the code but not change it |
| `cancel-in-progress: true` | A new push cancels a run still in progress on the same branch |
| `env: NODE_VERSION` | Node version, defined once and used as `${{ env.NODE_VERSION }}` |
| `runs-on: ubuntu-24.04` | Use a Linux machine provided by GitHub. Pinned to 24.04 because Playwright 1.58.2 does not support 26.04, which `ubuntu-latest` now means |
| `timeout-minutes: 30` | Stop the job if it hangs |

### Steps

| # | Step | Action or command | What it does |
|---|---|---|---|
| 1 | Checkout code | `actions/checkout` | Copies the repository onto the machine |
| 2 | Setup Node.js | `actions/setup-node` | Installs Node and caches npm downloads |
| 3 | Install dependencies | `npm ci` | Installs the exact versions in `package-lock.json` |
| 4 | Install Playwright browsers | `npx playwright install chromium --with-deps` | Installs Chromium and the Linux libraries it needs |
| 5 | Run Playwright tests | `npx playwright test --reporter=html,line --workers=1` | Runs every test in `tests/` |
| 6 | Upload HTML report | `actions/upload-artifact` | Saves `playwright-report/` for 30 days |

### Details worth knowing

- `--reporter=html,line` creates the HTML report and also prints progress in the log.
- `--workers=1` runs one test at a time, because the tests share one account and clear its bookings.
- `if: ${{ !cancelled() }}` uploads the report even when tests fail, which is when you need it most.
- `${{ github.run_id }}` gives each report a unique name.
- New `*.spec.js` files in `tests/` are picked up automatically. The workflow does not need changing.
- The tests run against the live site, `https://eventhub.rahulshettyacademy.com`, not the code in the push. A red run can therefore mean the site is down, or that someone else was using the same shared test account.

## 6. How to use it and find results on GitHub

### See a run

1. Open the repository and click the **Actions** tab.
2. Click **Playwright E2E Tests** on the left.
3. Click the latest run, then the **Run Playwright Tests** job to read each step's log.

### Download the HTML report

1. Sign in to GitHub (required for downloading artifacts).
2. Open the run and scroll down to **Artifacts** on its Summary page.
3. Click `playwright-report-<run id>` to download a zip file.
4. Unzip it and open `index.html` in a browser. Failed tests include a screenshot and video.

### Run it manually

**Actions** > **Playwright E2E Tests** > **Run workflow** > choose `main` > **Run workflow**.

To repeat an earlier run, open it and click **Re-run jobs**.

### Run the same tests locally

```bash
npm ci
npx playwright install chromium
npx playwright test
npx playwright show-report
```

## 7. Troubleshooting

| Problem | What to do |
|---|---|
| Push asks for a login or returns 403 | Sign in as a GitHub account with write access to the repository |
| Push rejected: "refusing to allow ... without `workflow` scope" | Your token needs the `workflow` scope to push files in `.github/workflows/` |
| Push rejected: "fetch first" | GitHub has commits you don't. Run `git pull`, then push again |
| Workflow does not start | Check that you pushed to `main` and that the file is in `.github/workflows/` |
| `npm ci` fails | `package.json` and `package-lock.json` don't match. Run `npm install` and commit the lock file |
| "Install Playwright browsers" fails | The installed Playwright version may not support the machine's Ubuntu version. Check `runs-on`, or upgrade Playwright |
| Tests fail only on GitHub | Download the report and check the screenshot and error, then re-run |
| "Deploy – Production" shows as skipped | Expected in this repository |
