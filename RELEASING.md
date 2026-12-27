# Releasing playroom-theme

Push a version tag from the current tip of `main` to run [Release Playroom](https://github.com/dills122/playroom/actions/workflows/release.yml). A tag is the approval to publish. Branch pushes, pull requests and the **Run workflow** button cannot publish a package or create a GitHub release.

| Tag | npm | GitHub |
| --- | --- | --- |
| `v0.5.0` | `latest` | Stable release |
| `v0.5.0-rc.1` | `next` | Prerelease |

## Prepare and rehearse

1. Update the version in `package.json` and `package-lock.json` together. For example, use `npm version 0.5.0 --no-git-tag-version`. Update versioned links in the README and workshop, then rebuild the checked-in files.
2. Add a section to `CHANGELOG.md` headed `## 0.5.0 · Title` with the exact version and user-facing notes. This section becomes the GitHub release description.
3. Run the [development checks](README.md#work-on-playroom), review `npm pack --dry-run` and land the changes on `main`.
4. To rehearse, select **Run workflow** on `main` or run `gh workflow run release.yml --ref main`. The workflow checks the branch, package, changelog and registry. It rebuilds, runs the browser suite and installs the tarball in a separate Tailwind project. It downloads the artifact and checks its digest. For a new version, it also runs `npm publish --dry-run`. A rehearsal has read-only repository permissions and cannot activate npm trust.

## Publish

Once the version is ready and the checks are green, substitute the real version in these commands. Only push the intended tag.

```sh
git switch main
git pull --ff-only origin main
git tag -a v0.5.0 -m "Playroom v0.5.0"
git push origin refs/tags/v0.5.0
```

The [workflow](.github/workflows/release.yml) requires the tag to match the package and point at the current `main` commit. It checks the committed build against a fresh build. The npm job uses the exact tested archive and a short-lived GitHub OIDC credential. A read-only job waits up to eight minutes for the version to appear and verifies the registry integrity value. A separate job then creates the GitHub release with the same tarball. Leave release creation to the workflow.

Check `npm view playroom-theme@0.5.0 version dist.integrity dist.attestations`, run `npm run test:package -- playroom-theme@0.5.0` and verify the [release](https://github.com/dills122/playroom/releases). Use the appropriate channel for prereleases.

## Optional VS Code companion

For a new extension version, [build and test the VSIX](docs/developer-tools.md#building-the-companion) from the release commit. After the workflow creates the GitHub release, attach the tested file with `gh release upload v0.15.0 playroom-theme-tools-0.1.0.vsix`, substituting the library tag and companion filename. Check the asset digest and download link. The extension has its own version. Keep the existing link when only the theme changes.

## Trusted publisher and recovery

The npm package trusts GitHub Actions repository `dills122/playroom`, workflow filename `release.yml`, no environment, with direct publication enabled. Only the npm job has `id-token: write`. Only the GitHub release job has `contents: write`. No long-lived npm token is needed. Protect write access to the repository, release tags and workflow files.

A new [npm trusted publisher](https://docs.npmjs.com/trusted-publishers/) must complete a successful first publication within two days. After that, the trust is bound to this repository. Playroom 0.5.0 was the [first automated publication](https://github.com/dills122/playroom/actions/runs/51980232531). If a future registration expires, remove the expired entry from npm and register the workflow again with a 2FA-enabled maintainer account and npm 11.15 or newer.

```sh
npm trust github playroom-theme --repo dills122/playroom --file release.yml --allow-publish
```

If `confirm-npm` times out, check `npm view playroom-theme@0.5.0 dist.integrity` with the release version. Once the value matches the digest from `prepare`, choose **Re-run failed jobs**. This retries verification and GitHub release creation without repeating the upload. A different integrity value stops the release immediately.

If only the GitHub job failed, rerun that job while the artifact is available. For a full rerun on the same main commit, the workflow accepts an existing npm version only when its integrity matches. A changed archive needs a new version. Never move an existing release tag.
