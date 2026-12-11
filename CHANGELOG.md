# Changelog

## side-tree

- Unreleased: clearer levels. The repo heading is a project with its own menu (Rename project…, Project icon…) and a tooltip; each space's mark says what it is (gray branch: main checkout, fork in the space color: worktree, gray terminal: outside git) and all spaces of a project sit at one level right of a guide line; an unnamed git space is labelled by its branch (numbered when two match) and the branch line is plain text, hidden on main/master; spaces outside git get a `No repo` heading; agent tooltips read project / space / tab and the card names the kind and path. The status order, its button and the `order` option are switched off for now; the `primary` chip is gone. Earlier: the card shows the live folder; right-click closes the details card; the active space is marked by an accent bar instead of a frame.
- 2026-12-10: project icons on repo headings (repo logo, picked image or a colored monogram); space order by who needs you or by status, drawn only, with a heading button; count per state on folded spaces; idle spaces fade after a day; long waits turn red; opt-in GitHub PR badges via gh; a details card on space rows; Dock badge and the "Next agent that needs you" command.
- 2026-12-10: first public version (based on Herdr 0.1.21 `sheet-side` and `main`).
