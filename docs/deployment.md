# Deployment

Pushes to `main` deploy to the `production` environment, and pushes to `development` to the `development`
environment, after the [validation](../.github/workflows/validate.yaml) passes. To redeploy, like after
changing a variable, run the [workflow](../.github/workflows/build-deploy.yaml) by hand:

```bash
gh workflow run build-deploy.yaml --ref main
```

## Set up deployments

1. Ask a sysadmin to create an ACDH Kubernetes project. Create a namespace in it with
   [Rancher](https://rancher.acdh-dev.oeaw.ac.at), and add "Service user for GitHub Actions"
   (`githubactions`) as a member of the project. The `KUBE_CONFIG` secret of the organization belongs to
   that user, so the workflow cannot deploy to a project without it.
2. Create a service issue in the ACDH [Redmine](https://redmine.acdh.oeaw.ac.at). Its number is the
   service ID, which labels the deployed pods, and selects the imprint.
3. Set the required variables, see [Variables and secrets](#variables-and-secrets) for others.
   Validation fails until `SERVICE_ID` is set.

   ```bash
   gh variable set SERVICE_ID --body "<service-id>"
   gh variable set KUBE_NAMESPACE --body "<namespace>"
   gh variable set NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL --body "https://imprint.acdh.oeaw.ac.at"

   # creates the environment
   gh api --method PUT "repos/{owner}/{repo}/environments/production"
   gh variable set PUBLIC_URL --env production --body "https://my-app.acdh-dev.oeaw.ac.at"
   ```

   To also deploy the `development` branch, create a `development` environment with its own `PUBLIC_URL`.

4. [Protect the environments](#protect-the-environments).
5. For a domain outside of `oeaw.ac.at`, set the [certificate issuer](#domains-and-certificates).
6. Optionally, change the `app_name` in the [workflow](../.github/workflows/build-deploy.yaml), which is
   the name of the deployment in the namespace.
7. Push to `main`. If the image cannot be pulled, set the visibility of the package in the GitHub
   container registry to public, and run the workflow again. The repository must be public as well.
8. Before launching on a public domain, allow [search engines](#search-engines).

### Protect the environments

Only allow the branch which deploys to an environment to use it, so that workflows on other branches
cannot read its secrets:

```bash
gh api --method PUT "repos/{owner}/{repo}/environments/production" --input - \
  <<< '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
gh api --method POST "repos/{owner}/{repo}/environments/production/deployment-branch-policies" \
  -f name=main
```

For the `development` environment, do the same with the `development` branch.

This only protects secrets which are set on the environment. Workflows on any branch can still read
secrets of the repository and the organization, like `KUBE_CONFIG`. Also protect the branches which
deploy, so that they only change with a pull request which passes the
[checks](./development.md#continuous-integration):

```bash
gh api --method POST "repos/{owner}/{repo}/rulesets" --input - <<'EOF'
{
  "name": "Deployed branches",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/main", "refs/heads/development"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": false,
        "do_not_enforce_on_create": true,
        "required_status_checks": [{ "context": "All checks", "integration_id": 15368 }]
      }
    }
  ]
}
EOF
```

The `integration_id` is the one of GitHub Actions, so that nothing else can report the check. With more than one
maintainer, set `required_approving_review_count` to `1`.

## Variables and secrets

Set GitHub variables and secrets on the environment, in the settings of the repository, when the value
would be wrong for another environment, even when there is only `production`. Set all others on the
repository. Environment values take precedence.

| Environment                                               | Repository                                 |
| --------------------------------------------------------- | ------------------------------------------ |
| `PUBLIC_URL`                                              | `SERVICE_ID`                               |
| `NUXT_PUBLIC_APP_BOTS`                                    | `KUBE_NAMESPACE`                           |
| `NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION`                | `NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL` |
| `NUXT_PUBLIC_APP_MATOMO_ID`                               | `NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG`    |
| `HELM_UPGRADE_EXTRA_ARGS`                                 | `NUXT_PUBLIC_APP_MATOMO_BASE_URL`          |
| `K8S_SECRET_*` which differ, e.g. API URLs or credentials |                                            |

Validation does not run in an environment, so it can only read repository variables.

All variables starting with `NUXT_PUBLIC_` are passed to the build, which validates them with the
[schema](../config/environment.ts). When adding a required one, also set it in both places of the
[validation](../.github/workflows/validate.yaml) workflow.

- `NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG`: set to `enabled` if the project uses Redmine settings for the
  [imprint](./imprint.md)
- `NUXT_PUBLIC_APP_MATOMO_BASE_URL` and `NUXT_PUBLIC_APP_MATOMO_ID`: set both to enable
  [analytics](./analytics.md)

Variables which the app reads at runtime need the prefix `K8S_SECRET_`, which is removed in the container.
For example, set the GitHub secret `K8S_SECRET_NUXT_API_TOKEN` to provide `NUXT_API_TOKEN`. If the
end-to-end tests need the variable, also set it in the [validation](../.github/workflows/validate.yaml)
workflow, and list it in [`e2e/docker/compose.yaml`](../e2e/docker/compose.yaml).

## Domains and certificates

Certificates are issued by `acdh-prod` by default, which works for `oeaw.ac.at` domains. For other domains,
set the variable `HELM_UPGRADE_EXTRA_ARGS` on the environment:

```
--set 'ingress.annotations.cert-manager\.io/cluster-issuer=letsencrypt-prod'
```

The ingress redirects http to https, and sets `strict-transport-security`. For a path on
`www.oeaw.ac.at`, TLS is terminated before the cluster. Follow the comments in
[`.github/auto-deploy-values.yaml`](../.github/auto-deploy-values.yaml).

## Health checks

Kubernetes requests `/api/health/live` and `/api/health/ready`, which respond with 200 while the server is
up. When the liveness check fails, the container is restarted, so it should only check the app itself. When
the readiness check fails, the pod gets no requests, so checks of services which the app cannot work
without, like a database, belong in [`ready.get.ts`](../server/api/health/ready.get.ts).

## Search engines

Search engines may not index the app by default: responses set `x-robots-tag: noindex, nofollow`.
`robots.txt` still allows all crawlers to fetch pages, so that they can see that header. For production
domains outside of `acdh-dev.oeaw.ac.at`, set `NUXT_PUBLIC_APP_BOTS` to `enabled` on the `production`
environment.

To verify the app in Google Search Console, prefer a domain property, which is verified with a DNS record and
needs no change to the app. Without access to the DNS, add a URL-prefix property, choose the HTML tag method, and
set the variable `NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION` on the `production` environment to the `content` of the
tag. The build reads it, so run the workflow again. Keep it set, because Google checks it again regularly.

## Docker image

Production image builds receive `NODE_VERSION` and `PNPM_VERSION` automatically in the deployment
workflow, as well as all GitHub variables starting with `NUXT_PUBLIC_`, in a file which is mounted as a
secret. Build secrets don't invalidate the Docker cache, so the hash of the file is a build argument.
Direct `docker build` calls must pass these explicitly. The file is run as a shell script, so quote
values with spaces or special characters. For example:

```bash
docker build \
  --build-arg NODE_VERSION="$(node -p process.versions.node)" \
  --build-arg PNPM_VERSION="$(pnpm --version)" \
  --build-arg BUILD_ENV_HASH="$(sha256sum .env.local | cut -d " " -f 1)" \
  --secret id=build_env,src=.env.local \
  .
```

In case the build needs actual secrets,
[mount another secret in the Dockerfile](https://docs.docker.com/build/building/secrets/).

## Static hosting

The workflow deploys a server. For a host which only serves files, `pnpm run build:static` prerenders all
pages into `.output/public`. Without a server, there are:

- No response headers, like the [security headers](./development.md#security-headers), and
  `x-robots-tag`, which keeps [search engines](#search-engines) from indexing the app. Set them on the host.
- No redirect from `/` to the preferred language, and no `index.html` for it. Add a redirect on the host.
- No api routes, health checks, [logs](./logging.md) and [traces](./tracing.md). The
  [imprint](./imprint.md) is included in the build, so it only changes with a new build.
