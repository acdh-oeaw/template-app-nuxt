---
name: update-template
description: Update an ACDH Nuxt app with changes made to its template since the app was created or last updated, like fixes in shared code, CI, or lint config. Use when asked to update, sync, or pull changes from the template.
---

# Update an ACDH Nuxt app from its template

`config/template.json` has the repository of the template, and the `commit` the app was last updated
to. Each commit on `main` of the template is one logical change, so pick the ones which concern the
app one by one, instead of merging everything.

1. Check that the working tree is clean, and that `origin` is not the template itself. Work on a new
   branch. If the app was created before the template had `config/template.json`, add the file with
   the `repository` below, and `null` as `commit`.

   ```json
   {
   	"repository": "https://github.com/acdh-oeaw/template-app-nuxt.git",
   	"commit": null,
   	"features": []
   }
   ```

2. Fetch the template without adding a remote. Use the printed hash in later commands, because other
   fetches replace `FETCH_HEAD`.

   ```bash
   git fetch --no-tags "$(jq -r .repository config/template.json)" main
   git rev-parse FETCH_HEAD
   ```

3. If `commit` is `null`, find the commit the app was created from, which has the same files as the
   first commit of the app. If nothing matches, ask the user.

   ```bash
   first="$(git rev-list --max-parents=0 HEAD | tail -n 1)"
   git log --format="%H %T" <hash> | grep " $(git rev-parse "$first^{tree}")$" | head -n 1 | cut -d " " -f 1
   ```

4. List the new commits with `git log --reverse --stat <commit>..<hash>`, and read the diffs of those
   which are not obvious. Sort them into:
   - Pick: fixes and improvements of code the app still has, and changes in `features/<name>/` of the `features` in
     `config/template.json`, which the app added.
   - Skip: changes which only concern code the app removed, features which it did not add,
     `tests/available-features.test.ts`, or the `template-setup` skill.
   - Ask: changes of behavior, conventions, or infrastructure, like a new response header, or a change
     which GitHub or cluster settings must match.
5. Show the user the three lists with a short reason for each commit, and wait for their decision.
6. Pick the commits, oldest first, with `pnpm run feature pick <hash>...`. It works like `git cherry-pick -x`, but
   also applies what a commit changes in the features which the app added, and leaves out files which only the
   template has. It prints changes of their dependencies, scripts, messages and steps, so make those by hand
   afterwards, except where the app differs on purpose. When there are conflicts, resolve them, add the files, and
   run `git cherry-pick --continue`:
   - Keep what the app changed on purpose, like names, content, design, and removed features, and
     apply the fix to it. Read both sides instead of resolving a whole file of code with `--ours` or
     `--theirs`.
   - Files the app removed stay deleted.
   - In `package.json`, keep the dependencies of the app, and take over changed versions. Restore
     `pnpm-lock.yaml` with `git checkout HEAD -- pnpm-lock.yaml`, and run `pnpm install`.
   - In `i18n/messages/`, keep the text of the app, and add new messages in each of its locales.
   - Don't take over images in `e2e/snapshots/`. Regenerate them in step 8.
   - When nothing is left of a commit, use `git cherry-pick --skip`.

   When it reports that the template does not have a feature anymore, because it became part of the template, or was
   removed: update to the commit before that first, and set `commit`. Then remove the name of the feature from
   `features` in `config/template.json`, so that it is code of the app, pick that commit, and keep the app's side of
   the feature. Ask the user whether to keep a feature which the template removed.

   A commit can also apply without conflicts and still add files or links the app does not need, so
   check each picked commit for them.

7. Set `commit` in `config/template.json` to the fetched hash, even when commits were skipped, so that
   the next update starts there. Commit it, and list the skipped commits with their reasons in the
   commit message.
8. Run `node ./scripts/env-sync.ts`, which adds new variables to `.env.local`. This comes first, because installing
   dependencies fails without required variables. Ask for values which are missing. Then run `pnpm install`,
   `pnpm run format:check`, `pnpm run lint:check`, `pnpm run styles:check`, `pnpm run types:check`, `pnpm test`, and `pnpm run test:e2e:docker`. If visual tests fail because of
   intended changes, regenerate the snapshots with the
   [documented workflow](../../../docs/testing.md#visual-tests), and review them.

Summarize what changed, what was skipped, and what is left to do by hand, like new variables, secrets,
or cluster settings. Suggest merging the branch without squashing it, so that the history shows which
commits were picked.
