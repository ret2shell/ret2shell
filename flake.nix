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
      rustToolchain = pkgs: pkgs.rust-bin.stable."1.100.1".default;
      nodejsFor = pkgs: pkgs.nodejs_24;
      pnpmFor = pkgs: pkgs.pnpm_12;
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
          inherit (pkgs) dockerTools fetchPnpmDeps stdenvNoCC;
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
          frontend = stdenvNoCC.mkDerivation (finalAttrs: {
            pname = "${name}-frontend";
            version = "git-${version}";
            src = ./web;

            pnpmDeps = fetchPnpmDeps {
              inherit (finalAttrs) pname version src;
              pnpm = pnpmFor pkgs;
              fetcherVersion = 5;
              hash = "sha256-zWtB84lzxpUuYF7uyr8UYYmqR03SpfwmtFWmjBXuU9w=";
            };

            nativeBuildInputs = with pkgs; [
              (nodejsFor pkgs)
              (pnpmFor pkgs)
              pnpmConfigHook
            ];

            buildPhase = ''
              runHook preBuild
              pnpm build
              runHook postBuild
            '';

            installPhase = ''
              runHook preInstall
              mkdir -p $out
              cp -r dist/. $out/
              runHook postInstall
            '';
          });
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
