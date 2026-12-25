# Agentic AI in QA: Using Claude Code Skills to Go from Requirements to Reviewed Tests

Most of us have asked a chatbot to "write a Playwright test for login". You get code that looks right, paste it in, and find that half the selectors don't exist.

Agentic AI works differently. It reads your code, writes the test, runs it, sees it fail and fixes it. This post explains what that means for QA, using a real example: EventHub, an event booking app built for QA practice.

## What is agentic AI?

Agentic AI is an AI system that works towards a goal by taking actions, checking the results and deciding what to do next.

| | Chat assistant | Agentic AI |
|---|---|---|
| **You give it** | A question | A goal |
| **It works with** | What you paste in | Your files, terminal and other tools you allow |
| **It returns** | Text to copy | Changed files and test results |
| **When something fails** | You report the error back | It reads the error and tries again |

**Claude Code** is Anthropic's agentic coding tool. It runs in the terminal, in IDEs, on the desktop and on the web. It can read a project, edit files and run commands, within the permissions you set.

## What are skills?

A skill is a folder containing a `SKILL.md` file: written instructions that teach the agent how your team does a particular job. Instead of retyping a long prompt, you write it once, keep it in Git and run it as a command.

```markdown
---
name: review-tests
description: Review Playwright test files for quality and best practices
argument-hint: [test file path or blank for all tests]
disable-model-invocation: true
---

You are a senior QA code reviewer.
1. Read the best practices skill. It is your checklist.
2. Read the test code and the frontend source.
3. Report issues with line numbers, severity and a fix.
```

Save it as `.claude/skills/review-tests/SKILL.md`, then type `/review-tests`. The `disable-model-invocation: true` line means it runs only when you ask for it.

Two kinds of skill work well together:

- **Knowledge skills** hold what the agent needs to know, such as business rules, selectors and coding standards.
- **Task skills** hold what the agent should do, such as creating scenarios or reviewing tests.

## The flow: four commands, one QA process

```text
Knowledge skills: business rules + Playwright standards
                          |
                          v
/create-scenarios  ->  What should we test?
        |              docs/test-scenarios.md
        v
/test-strategy     ->  At which layer?
        |              docs/test-strategy.md
        v
/generate-tests    ->  Write, run, debug, fix
        |              tests/*.spec.js
        v
/review-tests      ->  Is the test any good?
        |              issues, score, fixes
        v
Human review       ->  Decide, correct, merge
```

The first two steps each write a file that the next step reads. You can check and correct the work at every stage before moving on.

### What happened on EventHub

1. **Scenarios:** the suite grew from 53 to 184 scenarios, covering happy paths, business rules, security, negative, edge and UI cases. 37 were flagged because the code differed from the documentation or needed a decision.
2. **Strategy:** each scenario got one main layer: 27 unit, 64 API, 75 component and only 18 end-to-end.
3. **Tests:** the agent strengthened two existing booking tests and ran the file against the live site. All 6 tests passed.
4. **Review:** it scored the file 7.5/10 and listed 8 improvements, including a faulty sold-out filter that one test still used.

The most useful results weren't the code. The agent found that an existing "breadcrumb" check was looking at the page header, so the test passed without testing the breadcrumb. It also booked an event whose date had already passed, which raised a product question: should that be allowed?

## Its role in modern QA

Agentic AI takes on much of the repetitive work. The tester's role moves towards judgement.

| The agent does | The tester does |
|---|---|
| Drafts scenarios from rules and code | Decides which risks matter |
| Suggests a test layer for each one | Challenges the strategy |
| Writes, runs and debugs tests | Checks that the tests prove something |
| Points out where code and docs disagree | Decides which one is right |

## Requirements

**Tools**
- Claude Code, with a Claude account that includes it or API access
- A project in Git, so every change can be reviewed and undone
- A test framework. This example uses Playwright with Node.js
- Optional: the Playwright MCP server, which lets the agent control a browser directly

**Knowledge**
- Business rules in writing. The agent can't test a rule nobody wrote down
- Your team's test standards
- A `CLAUDE.md` file with the project's commands, structure and conventions

**Safeguards**
- A test environment and test accounts, never real customer data
- Limited permissions, and no secrets in prompts or skill files
- A person who reviews the output before it is merged

## How to start

1. Install Claude Code and open it in your project.
2. Run `/init` to create a `CLAUDE.md`, then correct anything it got wrong.
3. Write one knowledge skill containing your main business rules.
4. Write one task skill. A test reviewer is a good first choice because it doesn't need to change any files.
5. Try it on one small feature, and improve the skill each time the output falls short.

## Benefits

- **Broader coverage:** a fixed set of lenses prompts for security and edge cases that are easy to skip.
- **Consistency:** everyone uses the same standards, because they live in the repository.
- **Tests that have been run:** the agent executes its work instead of only suggesting it.
- **Traceability:** scenario IDs link the scenario, the strategy and the test.
- **Shared knowledge:** a senior tester's checklist becomes something the whole team can run.

## Limits to keep in mind

- **A passing test can still be a weak test.** Check what it asserts.
- **Out-of-date knowledge gives wrong results.** On EventHub, the documentation listed 10 seeded events but the code creates 3.
- **An agent reviewing its own tests is not an independent review.** Keep a human in the loop.
- **Setup still matters.** Missing browsers, shared accounts and unstable environments affect agents too.

## Conclusion

Agentic AI doesn't replace QA thinking; it depends on it. The quality of the output follows the quality of the rules, standards and review you put around it.

Skills are what make this practical. They turn your team's testing knowledge into something repeatable, versioned and shared. Start with one skill and one feature, and review the result as carefully as you would a new colleague's first pull request.

**Which QA task would you turn into a skill first?**

*#AgenticAI #ClaudeCode #QA #TestAutomation #Playwright #SoftwareTesting*
