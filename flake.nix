{
  description = "A flake for building the platform";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixpkgs-unstable";
    rust-overlay = {
      url = "github:oxalica/rust-overlay";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    {
      self,
      nixpkgs,
      rust-overlay,
    }:
    let
      inherit (nixpkgs) lib;
      forAllSystems = lib.genAttrs nixpkgs.lib.systems.flakeExposed;
      overlays = [ (import rust-overlay) ];
      pkgsBySystem = forAllSystems (system: import nixpkgs { inherit system overlays; });
      rustToolchain = pkgs: pkgs.rust-bin.stable."1.98.1".default;
      nodejsFor = pkgs: pkgs.nodejs_24;
      pnpmFor = pkgs: pkgs.pnpm_12;
      # `pnpm store add <directory>` needs pnpm v12.19.0 or later, but nixpkgs
      # still ships 12.9.0. Use the static binary pnpm publishes to npm, as
      # described in https://pnpm.io/nix#getting-pnpm.
      pnpmStaticFor =
        pkgs:
        let
          version = "12.31.0";
          platforms = {
            x86_64-linux = {
              archive = "exe.linux-x64-musl";
              hash = "sha512-50WiKd0HLE2qx21OzK+l1WBGOxJJlyE7d/Cg++UH6WLxIxptK7RNbHbF7pgz0qXtOtZP5pUKLf/W1CpK3iRlMg==";
            };
            aarch64-linux = {
              archive = "exe.linux-arm64-musl";
              hash = "sha512-LNjpKM5x3Nu2LqIHfn1QBD6CssAPcpUeOlnwPW8+hTEl9SXm+X0GIm749YiI4e8ZEKCvUgnkJCtNjA3CRCMAlg==";
            };
            x86_64-darwin = {
              archive = "exe.darwin-x64";
              hash = "sha512-n42JtIdYRR2a+hjSscRH18q0igZPhr5mX8DOyRpRBX48pRwgRftlarqQwZZQ4etadE17+NHJX3rlS77940fWCQ==";
            };
            aarch64-darwin = {
              archive = "exe.darwin-arm64";
              hash = "sha512-3lh5EZ3/x7mqcmhMcPeQNesUEP7cshw/xi2hiC7Agsv0MtFXaDuEYXSBafADmVjh04zKNQSbDoM3sLvnujHSiw==";
            };
          };
          inherit (pkgs.stdenv.hostPlatform) system;
          source =
            platforms.${system} or (throw "pnpm ${version} static build is not available for ${system}");
        in
        pkgs.stdenvNoCC.mkDerivation {
          pname = "pnpm";
          inherit version;
          src = pkgs.fetchurl {
            url = "https://registry.npmjs.org/@pnpm/${source.archive}/-/${source.archive}-${version}.tgz";
            hash = source.hash;
          };
          dontStrip = true;
          dontPatchELF = true;
          installPhase = ''
            install -Dm755 pnpm $out/bin/pnpm
          '';
        };
    in
    {
      devShells = forAllSystems (
        system:
        let
          pkgs = pkgsBySystem.${system};
          rust = (rustToolchain pkgs).override {
            extensions = [ "rust-src" ];
          };
        in
        {
          default = pkgs.mkShell {
            buildInputs = with pkgs; [
              rust
              pkg-config
              clang_multi
              lld

              (pnpmFor pkgs)
              (nodejsFor pkgs)

              hadolint
            ];
          };
        }
      );

      packages = forAllSystems (
        system:
        let
          pkgs = pkgsBySystem.${system};
          inherit (pkgs) dockerTools stdenvNoCC;

          pnpmOffline = pkgs.callPackage ./nix/pnpm-offline.nix { pnpm = pnpmStaticFor pkgs; };

          # Only the files that decide the dependencies, so that editing source
          # code does not compute the list again.
          pnpmManifests = lib.fileset.toSource {
            root = ./web;
            fileset = lib.fileset.unions [
              ./web/pnpm-lock.yaml
              (lib.fileset.maybeMissing ./web/pnpm-workspace.yaml)
              (lib.fileset.maybeMissing ./web/.npmrc)
              (lib.fileset.fileFilter (file: file.name == "package.json") ./web)
            ];
          };

          rustPlatform =
            let
              rust = rustToolchain pkgs;
            in
            pkgs.makeRustPlatform {
              cargo = rust;
              rustc = rust;
            };

          name = "ret2shell";
          version = self.shortRev or self.dirtyShortRev or (builtins.throw "No git version found");
        in
        {
          backend = rustPlatform.buildRustPackage {
            pname = "${name}-backend";
            version = "git-${version}";
            src = pkgs.nix-gitignore.gitignoreSourcePure ''
              flake.nix
              flake.lock
              nix
            '' ./.;
            cargoLock.lockFile = ./Cargo.lock;
            cargoBuildFlags = [ "--bin=r2s-server" ];
            doCheck = false;
            env.R2S_GIT_VERSION = version;
            nativeBuildInputs = with pkgs; [
              pkg-config
              clang_multi
              lld
            ];
            buildInputs = with pkgs; [
              aws-lc
              oniguruma
            ];
          };
          frontend = stdenvNoCC.mkDerivation {
            pname = "${name}-frontend";
            version = "git-${version}";
            src = ./web;

            nativeBuildInputs = with pkgs; [
              (nodejsFor pkgs)
              (pnpmStaticFor pkgs)
            ];

            configurePhase = ''
              runHook preConfigure
              export HOME=$TMPDIR/home
              export pnpm_config_pm_on_fail=ignore
              mkdir -p "$HOME"
              pnpm store add ${pnpmOffline.tarballs (pnpmOffline.sbom pnpmManifests)}
              pnpm install --offline --frozen-lockfile --trust-lockfile
              runHook postConfigure
            '';

            buildPhase = ''
              runHook preBuild
              pnpm run build
              runHook postBuild
            '';

            installPhase = ''
              runHook preInstall
              mkdir -p $out
              cp -r dist/. $out/
              runHook postInstall
            '';
          };
          dockerImage =
            let
              gitConfig = pkgs.writeTextDir "etc/gitconfig" (
                lib.generators.toGitINI {
                  user = {
                    email = "platform@ret.sh.cn";
                    name = "Ret2Shell";
                  };
                }
              );
              inherit (self.packages.${system}) frontend backend;
            in
            dockerTools.buildLayeredImage {
              inherit name;
              tag = "latest";
              config = {
                Entrypoint = [ "/bin/tini" "--" "/bin/r2s-server" ];
                WorkingDir = "/var/lib/ret2shell";
                Env = [ "PATH=/bin:/usr/bin:/sbin:/usr/sbin" ];
                ExposedPorts = {
                  "8080/tcp" = { };
                };
                Healthcheck = {
                  Test = [ "CMD-SHELL" "curl -fsSL http://localhost:8080/api/ping || exit 1" ];
                  Interval = 300 * 1000000000;
                  Timeout = 3 * 1000000000;
                  StartPeriod = 10 * 1000000000;
                  Retries = 1;
                };
              };
              contents = (
                [
                  gitConfig
                  (stdenvNoCC.mkDerivation {
                    inherit (frontend) name version;
                    src = frontend;
                    installPhase = ''
                      mkdir -p $out/var/www/html
                      cp -r $src/. $out/var/www/html/
                    '';
                  })
                  (stdenvNoCC.mkDerivation {
                    inherit (backend) name version;
                    src = backend;
                    installPhase = ''
                      mkdir -p $out/bin
                      cp $src/bin/r2s-server $out/bin/r2s-server
                    '';
                  })
                  (pkgs.runCommand "ret2shell-image-dirs" { } ''
                    mkdir -p \
                      $out/var/log/ret2shell \
                      $out/var/cache/ret2shell \
                      $out/var/lib/ret2shell
                  '')
                ]
                ++ (with pkgs; [
                  bashInteractive
                  coreutils
                  curl
                  git
                  skopeo
                  tini
                ])
              );
            };
        }
      );
    };
}
