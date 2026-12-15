# pkgr/action

GitHub Action for packaging apps as DEB or RPM. Should be used as a replacement for [Packager.io](https://packager.io) hosted service.

The packaging image compiles missing Ruby, Node, and Python runtimes itself, while it packages the application. The action caches those runtimes apart from the application build cache. No hosted `buildcurl.com` or `barebuild.com` compiler is required. The packaging container shares the host network, so a build can reach the job's service containers on `127.0.0.1`.

This version of the action needs pkgr images that carry their own compiler. If you pin `pkgr_version`, pin a pkgr commit that includes it.

Use `@v1` if you pin an older pkgr commit or still target `ubuntu:20.04`, `el:8` or `sles:12`: those images have no compiler of their own, and `v1` runs one next to them.

## Usage

### Building Packages

Build packages for multiple Linux distributions in parallel:

```yaml
name: Package
on: [push]

jobs:
  build:
    name: ${{ matrix.target }}
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        target:
          - debian:10
          - debian:11
          - debian:12
          - ubuntu:22.04
          - ubuntu:24.04
          - el:7
          - el:9
          - sles:15
    steps:
      - uses: actions/checkout@v4

      - uses: pkgr/action/package@v2
        id: package
        with:
          target: ${{ matrix.target }}
          version: '1.0.0'

      - name: Upload
        uses: actions/upload-artifact@v4
        with:
          name: ${{ steps.package.outputs.package_name }}
          path: ${{ steps.package.outputs.package_path }}
```

### Building and Publishing Packages

To publish packages to a repository, add a separate publish step after building. Contact support@packager.io to obtain a publish token.

```yaml
name: Package and Publish
on: [push]

jobs:
  build:
    name: ${{ matrix.target }}
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        target:
          - debian:10
          - debian:11
          - debian:12
          - ubuntu:22.04
          - ubuntu:24.04
          - el:7
          - el:9
          - sles:15
    steps:
      - uses: actions/checkout@v4

      - uses: pkgr/action/package@v2
        id: package
        with:
          target: ${{ matrix.target }}
          version: '1.0.0'

      - name: Upload
        uses: actions/upload-artifact@v4
        with:
          name: ${{ steps.package.outputs.package_name }}
          path: ${{ steps.package.outputs.package_path }}

      - name: Publish
        uses: pkgr/action/publish@v2
        with:
          target: ${{ matrix.target }}
          token: ${{ secrets.PACKAGER_PUBLISH_TOKEN }}
          repository: ${{ github.repository }}
          channel: ${{ github.ref_name }}
          file: ${{ steps.package.outputs.package_path }}
```

**Note:** Store your publish token as a GitHub secret named `PACKAGER_PUBLISH_TOKEN` in your repository settings.

<img width="1684" alt="Building packages across linux distributions" src="https://github.com/pkgr/action/assets/6114/72388c40-6e97-4481-899a-9a67b081e6fa">
