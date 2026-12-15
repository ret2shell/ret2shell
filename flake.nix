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
    in
    {
      devShells = forAllSystems (
        system:
        let
          pkgs = pkgsBySystem.${system};
          rust = pkgs.rust-bin.stable.latest.default.override {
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

              pnpm
              nodejs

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
              rust = pkgs.rust-bin.stable.latest.default;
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
              inherit (pkgs) pnpm;
              fetcherVersion = 5;
              hash = "sha256-zWtB84lzxpUuYF7uyr8UYYmqR03SpfwmtFWmjBXuU9w=";
            };

            nativeBuildInputs = with pkgs; [
              nodejs
              pnpm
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
              contents = (
                [
                  gitConfig
                  (stdenvNoCC.mkDerivation {
                    inherit (frontend) name version;
                    src = frontend;
                    installPhase = ''
                      mkdir -p $out/var/www
                      cp -r $src $out/var/www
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
                ]
                ++ (with pkgs; [
                  bashInteractive
                  coreutils
                  curl
                  git
                  skopeo
                ])
              );
            };
        }
      );
    };
}
