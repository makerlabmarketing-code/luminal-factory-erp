---
name: luminal-erp-ui-review
description: Use for ERP UI audits, Vietnamese workflow usability, dashboard or table layout, and testing responsive behavior, forms, or side panels.
---

# Luminal ERP UI review

Follow the [ERP design record](../../../DESIGN.md) and
[ERP UI rules](../luminal-erp/references/ui-rules.md). Use the operational task and
role to evaluate the screen before considering visual changes.

1. **Choose the workflow and evidence.** Identify the route, role, task, and
   states the affected user can reach. Review the existing component and its
   shared styles. Follow the [ERP browser QA guide](../../../docs/qa/erp-browser-qa.md)
   for session handling, read-only production review, and handling evidence.
2. **Inspect the task in context.** In a list, test title and action clarity,
   filters, row selection, table or Kanban scrolling, and loading/empty/error
   states. In a create/edit panel, test focus on open, Tab, Escape while idle,
   restoration on close, internal scroll, and access to Lưu/Hủy. Exercise
   validation and failed save with local fixtures or a test environment. Include
   a narrow layout and long Vietnamese labels when relevant.
3. **Verify findings.** Use the console and code to confirm each issue. If an
   approved Impeccable CLI is available, its
   [detector](https://github.com/pbakaus/impeccable) can check selected source
   files or a local fixture. Use the in-repo browser harness for role-specific
   states. A guest login screen qualifies only as guest evidence. Record the
   authenticated state as unverified when a suitable session or fixture is missing.
4. **Apply approved fixes and compare.** Reuse existing page, table, field,
   status, and drawer primitives. Capture before and after under the same role
   and viewport, using sample data or sanitized evidence. Report task impact,
   reproduction, and source location. Verify the changed interaction and its
   keyboard and responsive behavior before closing the finding.

Treat visual and accessibility automation as supporting evidence. Validate the
user's actual task path, especially after density, form, or navigation changes.
