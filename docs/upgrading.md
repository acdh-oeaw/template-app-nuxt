# Upgrading

## Updates from the template

Apps are copies of the template, so they don't get its later changes by themselves. Ask an agent to
update the app with the [`update-template` skill](../.agents/skills/update-template/SKILL.md). It lists
what changed since the `commit` in [`config/template.json`](../config/template.json), and picks the
changes which concern the app. Apps created before the skill existed can copy its folder.

This relies on every commit on `main` of the template being one logical change.

## GitHub Actions

Actions are pinned to a commit, because the workflows handle secrets, and a tag can be moved. To update
one, replace the hash, and the version in the comment. When a tag is listed twice, use the hash of the
line ending with `^{}`:

```bash
git ls-remote --tags https://github.com/actions/checkout.git "v7*"
```
