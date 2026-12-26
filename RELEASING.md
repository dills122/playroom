# Releasing playroom-theme

Stable GitHub releases run [release.yml](.github/workflows/release.yml). The workflow calls the same checks as a pull request, verifies the tag against the package version, then stages the archive on npm for maintainer approval. The staging job alone receives GitHub’s OIDC permission. It uses the tracked build from the checked commit after a clean rebuild passes. No npm token is needed in GitHub.

## One-time npm setup

npm requires an existing package before it accepts a [trusted publisher](https://docs.npmjs.com/trusted-publishers/). For the first release, a maintainer signs in with 2FA and stages the tested archive from the release commit using npm 11.15 or newer. Review the package and approve it on npm. Once the version is live, create the matching GitHub release. The workflow checks the published archive’s integrity and skips a duplicate upload.

Before the first release through Actions, configure the trusted publisher in the package settings or run the following from a signed-in maintainer account.

```sh
npm trust github playroom-theme --repo dills122/playroom --file release.yml --allow-stage-publish
```

Leave the environment field empty and grant staging only. npm requires a successful first publish through a new trust configuration within two days. Set it up when the first automated release is ready.

## Releasing a stable version

1. Update the version in the manifest and lockfile, changelog, workshop and versioned links. Keep demo assets outside the npm file list.
2. Run the [development checks](README.md#work-on-playroom) and inspect `npm pack --dry-run`. Commit the regenerated home page and distribution files. Push and wait for the checks to pass.
3. Publish a GitHub release at that commit with a tag such as `v0.4.1`. Drafts and prereleases do not stage packages. The release job fails if the tag disagrees with the manifest or npm already has different bytes under that version.
4. Follow the [staged publishing instructions](https://docs.npmjs.com/staged-publishing/). Check the name, version, publisher, archive and checksum in **Staged Packages** on npm, then approve with 2FA.
5. Verify the live version with `npm view playroom-theme version dist.integrity` and test the registry package with `npm run test:package -- playroom-theme@0.4.1`, substituting the version you released. Check the workshop and gallery with `npm run test:pages -- --live`.

If approval is pending, review the existing stage before retrying. A published version is immutable. Use a new patch version for corrections.
