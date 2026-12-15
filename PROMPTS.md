# Prompts

I used AI tools throughout this assignment: Claude for planning and design, and Claude Code for the implementation. Below are the prompts that shaped the work. Planning prompts are summarised; the implementation prompts are translated into English (I wrote them in Turkish) and trimmed to the important ones. Short approvals such as "yes, merge it" are left out.

Every pull request was reviewed and approved by me before it was merged.

## 1. Planning (summarised)

I planned the whole project in a conversation with Claude before writing any code. The goal was a single plan file that an AI coding agent could follow step by step, with every decision made up front. Examples of the prompts I used:

- "Here is the take-home assignment. Go through every requirement and suggest a stack and architecture. Go is preferred for the backend, React with TypeScript for the frontend."
- "Should the API have one endpoint per operation, or one endpoint with an operation name? Compare the options and recommend one."
- "Floating point gives 0.1 + 0.2 = 0.30000000000000004. How should the backend handle precision, rounding and very large or very small numbers?"
- "List every edge case the calculator must handle (division by zero, 0^0, square root of a negative number, invalid input, huge exponents) and which HTTP status and error code each should return."
- "Should the calculator use operator precedence, or immediate execution like a pocket calculator? Which fits the assignment's priorities better?"
- "Suggest a few extras that improve usability without going beyond the assignment's scope, and list what we should deliberately not add."
- "Design the UI: show me a visual demo. I want a flat, cartoon-like style, not a copy of an existing calculator. Let's choose colours, a font and the desktop and phone layouts together."
- "How should the frontend be tested, and what coverage should we aim for in each layer?"
- "Plan the work as a sequence of small pull requests with conventional commit messages, CI, Docker and a README outline, so that each step can be reviewed on its own."
- "Write all of these decisions into one PLAN.md file. It will be the single source of truth for Claude Code, so it must be precise enough to follow without guessing."

## 2. Starting the implementation (Claude Code)

The first prompt to Claude Code, translated:

> We are going to do a take-home assignment for a job application in this folder. All decisions are in PLAN.md; it is the single source of truth.
>
> 1. Read PLAN.md carefully from start to finish without skipping any section.
> 2. Compare every item of the assignment instructions (Objective, Functional, Non-Functional, Constraints, Deliverables, Instructions) with the plan, and show me a table: instruction → where and how the plan covers it. If anything is missing or contradicts the instructions, say so and propose a fix. Also list what the plan adds beyond the instructions, and check that each one is an approved extra.
> 3. Check the environment and report: Go, Node, npm, git, gh and Docker versions; gh auth status; that the project folder is empty; and the git user name and email.
> 4. Briefly summarise how the decisions in section 12 will be applied.
> 5. Then stop without creating any files, and ask for my approval to start PR 0.
>
> Rules for the whole project:
> - Code, commit messages, PR texts and the README are in English.
> - Do not deviate from the plan or add features that are not in it. If something looks impossible or wrong, stop and ask me.
> - Before opening each PR, check that it fully meets the related instructions and its definition in the plan, and say so briefly in the PR summary.
> - Do not merge any PR until CI is green and I have approved it.
> - No AI attribution lines in commit messages or PR descriptions.
> - Create PROMPTS.md completely empty in the first commit and do not write anything into it yourself. After the last PR is merged, stop and remind me; we will decide its content together.

## 3. During the implementation (selected)

- "Can I run the whole app with Docker with a single command?"
- "Keep the result on one line on the display. Do it as a separate PR and fix the screenshots too."
- "I don't like the new font size. Bring back the original sizes, and limit the number of digits in a result so that the longest result fits on one line. The phone screenshot shows `100 −` and `7`, which is not meaningful: use a real calculation, the same as on the desktop. Also, show some example calculations in the history when the app first opens."
- "Did you run all the tests? The instructions are in PLAN.md: check everything one last time."
- "Does the README include everything that is required? Does it explain why the history was added and what it does?"
