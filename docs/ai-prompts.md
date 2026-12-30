# AI-assisted development

I gave T3 Code the [project brief](../PROMPT.md) and asked it to stop after each phase so I could review the code and test results before deciding what to do next.

## A change after review

The first version passed all 13 browser tests, but I still had to split a calculation like `(2 + 3) × 4` into two separate steps. I put packaging on hold and asked for a default keypad, support for parentheses and operator precedence, and smoke tests in Firefox and WebKit.

The original form is still available in Guided mode. The keypad sends the full expression to the [Go evaluator](../backend/internal/calculator/expression.go). The [browser tests](../frontend/e2e/keypad.smoke.spec.ts) cover both modes, and the [verification record](progress.md) shows the results before and after this change.

## Development prompts

These are the nine messages I sent in order. In message 6, I explain what I wanted to change before moving on to packaging.

### 1. Initial instructions

> Read PROMPT.md fully. Do not skip any instructions. That is your ultimate prompt for this project. After reading:
>
> Begin with Phase 0.\
> Inspect the existing environment and establish a concise architecture and execution plan. Determine whether T3 Code delegation provides meaningful overall resource savings.\
> If delegation would increase total usage or introduce unnecessary risk, explicitly select single-agent execution.\
> Then initialize the project and proceed through the milestones incrementally, validating each one before advancing.\
> Your responsibility is to deliver a complete, professionally engineered, maintainable, tested, documented, and deployable application.\
> DO NOT commence phase 1 without explicit instruction to do so.

### 2. Project setup

> Phase 0 approved. Proceed with Phase 1. Do not commence Phase 2 without explicit approval.

### 3. Backend implementation

> PROMPT.md will be included in the public repo. Push the changes to my github.\
> Phase 1 approved. Proceed with Phase 2. Do not commence Phase 3 without explicit approval.

### 4. Frontend implementation

> Phase 2 approved. Proceed with Phase 3. Do not commence Phase 4 without explicit approval.

### 5. Integration testing

> Phase 3 approved. Proceed with Phase 4. Do not commence Phase 5 without explicit approval.

### 6. Keypad and expression support

> Phase 4 partially accepted. Next iteration will be Phase 4.1 . Do not commence phase 5
>
> -Implement a numpad UI for optional desktop ease of use. Make it a default element\
> -Add support for more-than-two consecutive operations that follow conceptual rules of math. The current UI only supports a single operation between two numbers. Add support for parentheses as well.\
> -Add a polished desktop and a mobile screenshot to README\
> -Document that clipboard access generally requires a secure context such as HTTPS or localhost.\
> -Implement a focused Firefox and WebKit smoke test
>
> -Create a ROADMAP.md file and document every phase. Update it as we progress.

### 7. Packaging and continuous integration

> Phase 4.1 approved. Proceed with Phase 5. Do not commence Phase 6 without explicit approval.

### 8. Local release checks

> Hold off on pushing the code until the Github service recovers. Only commit locally.\
> Phase 5 approved. Proceed with Phase 6.

### 9. Final push

> Phase 6 approved. Trying pushing the final product again.
