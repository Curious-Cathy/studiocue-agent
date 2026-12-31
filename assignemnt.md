# Product Engineering Assignment - GoStudio.ai

<aside>
📧

**Submit your project and send all questions to careers@email.gostudio.ai**

Please use this one address for both your submission and any query about this assignment.

</aside>

## Hiring process

| Step | What happens |
| --- | --- |
| 1. Shortlist | You are shortlisted for the Product Engineering Intern role |
| 2. Assignment | You complete this assignment and email it to careers@email.gostudio.ai |
| 3. Offline interview | Shortlisted students visit our office in Indiranagar, Bengaluru |
| 4. Internship | Selected interns join us (paid, in-office, 3 to 6 months) |

## The assignment

Build an AI creative agent: a chat web app where a user describes what they want, and an agent built on the **fal Agent SDK** creates or edits images and videos. Think pollo.ai/agent or fal.ai/agent.

### About this role

This is a **Product Engineering** role. The scope is open on purpose: we want to see how you think from the user's side, choose the features that matter most, and build them.

Start with a **basic, working prototype**: a user types a request, sees the agent work, and gets an image or video back. Get that working end to end before you add polish or extras.

### The product

The conversation should feel agentic, like ChatGPT. The user describes a goal; the agent asks questions when needed, runs generation tasks, and shows the results in the thread. Users can attach their own photos, videos or URLs, and return to past conversations and their generations.

### References

- Live products: fal.ai/agent and pollo.ai/agent
- Walkthrough video: YouTube

## Key facts

| Item | Detail |
| --- | --- |
| Role | Product Engineering Intern |
| Assignment | Build an AI creative agent, similar to pollo.ai/agent, using the fal Agent SDK |
| Deadline | Submit within 5 days of receiving the assignment email. Plan for 1 to 2 days of focused work. |
| Stack | JavaScript or TypeScript with the fal Agent SDK (alpha). Add a small amount of fal credit to test it. |
| AI coding tools | Allowed. You must be able to explain every part of your code in the review call. |
| Submit to | careers@email.gostudio.ai |
| Questions | careers@email.gostudio.ai |

## Scope

**You decide the scope.** Within the 1 to 2 day budget, you choose what goes live now and what comes next. We judge these decisions as much as the code.

**Time budget: scope this for 1 to 2 days of work, at most.** You will not have time to build everything listed in this brief. Decide which features to build, how much time each one gets, and what you will cut, so that you deliver a working result within that budget.

| Version | What it means |
| --- | --- |
| Version 1: what you ship live | A working version that a real user can open and use. At minimum, a user types a request in a prompt box and gets an image or video back from the agent. Beyond that, build the features you believe matter most to users. |
| Version 2: what you would pick up next | The features you chose not to build now, in priority order, each with one line on why it matters to users. |

**Feature ideas to choose from** (a starting point, not a checklist):

- A chat thread that shows the agent's replies as they arrive
- Images shown as cards, videos in a player, and running tasks as a live progress card
- Upload an image, video or URL for the agent to reference or edit
- Model selection for image and video
- Conversation history: list, reopen and start conversations
- Saved skills: reusable recipes that run in one click
- OpenUI forms for the agent's questions and approvals
- Audio and 3D generation
- User login

State your Version 1 and Version 2 lists clearly at the top of your README and in your write-up.

## Using the fal Agent SDK

The SDK connects your JavaScript or TypeScript app to fal Agent. It is in alpha, so check the docs for recent changes before you start.

- Quickstart
- SDK overview
- Configuration
- Responses and recovery
- Questions and approvals
- Media

## Deliverables

| Deliverable | Required? | What to include |
| --- | --- | --- |
| Git repository | Required | A README with setup steps, required environment variable names, and how to run the app |
| Write-up (one page) | Required | The user problems you focused on, the features you chose and why, what you left for Version 2, and what you learned |
| Demo video | Optional | 3 to 5 minutes showing the app working end to end |
| Live link | Optional | If you deploy, share the link and note any login or access steps in the README |

## How to submit

Email everything to **careers@email.gostudio.ai**. Make sure the repository link and any live link open for us without a request for access.

### Submission checklist

- [ ]  The core flow works end to end: a request goes in, an image or video comes back
- [ ]  Git repository link is included and opens for us
- [ ]  README has setup steps, environment variable names and how to run the app
- [ ]  README and write-up state your Version 1 and Version 2 lists
- [ ]  One-page write-up is included
- [ ]  Demo video and live link are included if you made them (optional)
- [ ]  You can explain every part of your code, including any AI-generated code
- [ ]  Sent to careers@email.gostudio.ai within 5 days of receiving the assignment email

## How we evaluate

We are not looking for the most features. We are looking for good product judgement, shown in working software.

| Criterion | What we look for |
| --- | --- |
| User perspective | A first-time user understands the app and gets a result without help |
| Prioritisation | You chose the features that matter most to users and built them well |
| Execution | The core flow works end to end and fails gracefully |
| Trade-offs | You planned your time well and can explain what you cut and why |

