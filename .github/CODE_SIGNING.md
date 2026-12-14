# Code signing policy

**English** | [Português](#política-de-assinatura)

Serial ClipPRO's official downloads are published in [GitHub Releases](https://github.com/denishark333/SerialClipPRO-Local-AI/releases) and linked from [serialclip.pro](https://www.serialclip.pro/).

## Current signatures

Release 3.5.1 uses a detached Ed25519 signature (`.exe.sig`) checked by the installed application's updater against embedded public keys: the main key and an offline backup key, so updates keep working if the main key is ever lost. This is separate from Windows Authenticode. The 3.5.1 installer does not have an Authenticode signature, and this project is not yet approved for signing by SignPath Foundation.

The private Ed25519 key remains outside this repository and is not supplied to the validation workflow. A SHA-256 file identifies the download but does not replace a signature.

## Responsibilities

- Author, committer and reviewer: [Denis Carvalho / SerialHealer (`denishark333`)](https://github.com/denishark333).
- Release and signing approver: the same maintainer.
- Changes from external contributors are reviewed before merging. Every official signing request requires the maintainer's manual approval; a successful build alone does not authorize publication.
- The maintainer uses GitHub MFA. Any future team member with signing or repository write access must use MFA; SignPath access must also use MFA when configured.

## Build and signing process

The manually dispatched [Installer validation workflow](workflows/build-installer.yml) builds on a GitHub-hosted Windows runner from the selected `main` commit. It installs locked Python dependencies, uses `npm ci`, checks tests and translations, compiles the desktop application and installer, and runs the packaged self-test. Actions are pinned to commit hashes; the Inno Setup download is versioned and hash-checked.

Its artifacts include an **unsigned validation installer** and evidence identifying the source commit, run, dependencies, package files and hashes. They are not official updates and must not replace the published Release. Artifact retention is 14 days; the workflow must be run again if evidence expires before review.

The [first successful installer validation run](https://github.com/denishark333/SerialClipPRO-Local-AI/actions/runs/47082778669) built commit `133a857576243220f5c23e462df404be84ff9a44`. Compilation, tests, packaged self-test and evidence upload completed successfully. This does not constitute SignPath approval or manual functional validation of that installer.

After SignPath approval and configuration, the intended sequence is: build and validate; upload the unsigned artifact for origin verification; obtain manual approval and Authenticode signing; verify the returned artifact; calculate its final SHA-256 and generate the existing Ed25519 signature; manually publish the final files. Neither SignPath credentials nor automated release publication are enabled by this preparatory workflow.

When signing is approved and in use, the download pages will include the required attribution: “Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).” This statement is not a claim of current sponsorship.

## Privacy and reporting

See the [application privacy policy](../PRIVACY.md), including automatic update checks, remote images and third-party downloads. Report suspected tampering through the [security policy](SECURITY.md).

## Política de assinatura

Os downloads oficiais são publicados nas [Releases do GitHub](https://github.com/denishark333/SerialClipPRO-Local-AI/releases) e indicados em [serialclip.pro](https://www.serialclip.pro/).

A versão 3.5.1 usa assinatura Ed25519 separada (`.exe.sig`), conferida pelo atualizador com as chaves públicas do app: a principal e uma reserva guardada fora do PC, para as atualizações continuarem se a principal se perder. Isso não é Authenticode: o instalador 3.5.1 não possui essa assinatura do Windows. O projeto ainda não foi aprovado pela SignPath Foundation. A chave privada permanece fora do repositório e do workflow de validação.

Denis Carvalho / SerialHealer ([`denishark333`](https://github.com/denishark333)) é autor, committer, revisor e aprovador das releases e assinaturas. Contribuições externas passam por revisão. Cada assinatura oficial exige aprovação manual do mantenedor, que utiliza MFA no GitHub. Novos integrantes com acesso de escrita ou assinatura devem utilizar MFA; o acesso à SignPath também deverá utilizá-lo quando configurado.

O workflow manual de validação gera o pacote a partir de um commit da `main`, em runner Windows hospedado pelo GitHub, com dependências controladas, testes e self-test. Os artefatos são de validação, **sem Authenticode e sem assinatura Ed25519 oficial**, e expiram em 14 dias. Não substituem a Release publicada.

A [primeira execução aprovada](https://github.com/denishark333/SerialClipPRO-Local-AI/actions/runs/47082778669) compilou o commit `133a857576243220f5c23e462df404be84ff9a44`, com testes, self-test e upload das evidências concluídos. Isso não equivale à aprovação da SignPath nem ao teste funcional manual desse instalador.

Depois da aprovação e configuração da SignPath, a sequência prevista será validar o build, submeter o artefato para conferência de origem, aprovar e receber a assinatura Authenticode, verificar o resultado e somente então gerar o SHA-256 e o `.sig` Ed25519 finais. A publicação continuará exigindo decisão do mantenedor. O workflow preparatório não configura credenciais nem publica releases.

Quando o serviço estiver aprovado e em uso, as páginas de download receberão a atribuição exigida à SignPath.io e à SignPath Foundation. Consulte a [política de privacidade](../PRIVACY.md) e a [política de segurança](SECURITY.md).
