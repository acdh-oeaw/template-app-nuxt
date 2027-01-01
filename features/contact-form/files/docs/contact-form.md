# Contact form

The [contact page](../app/pages/contact.vue) has a [form](../app/components/contact-form.vue), whose messages the
[api route](../server/api/contact.post.ts) sends by email. Replies go to the address in the form. The form also works
without JavaScript.

## Local development

Start [Mailpit](https://mailpit.axllent.org), one of the [local services](./development.md#local-services), which shows all mails on http://localhost:8025, and never delivers them:

```bash
docker compose up --detach mailpit
```

The variables are in `.env.local.example`. The [end-to-end tests](./testing.md) don't need Mailpit, because they start
[their own mail server](../e2e/lib/mail-server.ts).

## Deployments

Set the recipient on each environment, so that messages from development don't go to the real inbox:

```bash
gh variable set K8S_SECRET_NUXT_CONTACT_FORM_RECIPIENT --env production
```

By default, the app sends mails from `noreply@oeaw.ac.at` with the SMTP server of the ÖAW, which accepts them from the
ACDH cluster without credentials. For another one, set these [variables and secrets](./deployment.md#variables-and-secrets),
with the prefix `K8S_SECRET_`:

- `NUXT_EMAIL_FROM`: address which the server may send from
- `NUXT_EMAIL_SMTP_HOST` and `NUXT_EMAIL_SMTP_PORT`: port 465 uses TLS, and all others require STARTTLS
- `NUXT_EMAIL_SMTP_USERNAME` and `NUXT_EMAIL_SMTP_PASSWORD`: set the password as a secret

When a message cannot be sent, the form shows an error, and the reason is in the [logs](./logging.md). They don't
include messages.

The form needs a server, so it does not work with [static hosting](./deployment.md#static-hosting).

## Spam

Bots which fill in a hidden field get the same response as people, but nothing is sent.

### Rate limit

The app can also limit each address to 5 messages in an hour. This is off by default, because with the ingress class
`traefik` the app does not receive the addresses of clients, so all people would share one limit. To turn it on:

1. Ask a sysadmin to approve the ingress class `traefik-proxy-protocol` for the app. The proxy in front of the cluster
   must send the host there. Otherwise, the url responds with a 404 page of the cluster, and cert-manager gets no
   certificate.
2. After the approval, set it in [`.github/auto-deploy-values.yaml`](../.github/auto-deploy-values.yaml):

   ```yaml
   ingress:
     className: "traefik-proxy-protocol"
   ```

   When the app was already deployed with another class, delete its certificate after deploying the change, so that
   cert-manager creates it again with the new class. Otherwise, renewals can fail, which only shows when the old
   certificate expires. Find its name with `kubectl get certificate -n <namespace>`, and delete it with
   `kubectl delete certificate <name> -n <namespace>`.

3. Set the number of addresses which trusted proxies add to the `x-forwarded-for` header. This is 1 on the ACDH cluster,
   although there is another proxy in front of it, because Traefik replaces the header:

   ```bash
   gh variable set K8S_SECRET_NUXT_CONTACT_FORM_TRUSTED_PROXY_COUNT --body 1
   ```

   When TLS is terminated before the cluster, like for a path on `www.oeaw.ac.at`, that proxy can add another address, so
   check the header which the app receives first.

4. Deploy, check that the app receives the addresses of clients, and not the one of a proxy, and send a test message.
   When the number is higher than the number of addresses in the header, sending fails, and the reason is in the logs.

The limit is in memory, so it is separate for each instance of the app, and a restart resets it.

## Remove

Run `pnpm run feature remove contact-form`, see
[optional features](./integrations.md#add-and-remove). Then update the [snapshots](./testing.md#visual-tests).
