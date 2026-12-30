// Pinned distribution components from the Rust 1.89.0 channel manifest.
export const nativeAndroid = Object.freeze({
  ndk:'28.2.13676358', cmake:'3.22.1', api:29, abi:'arm64-v8a',
  target:'aarch64-linux-android', rust:'1.89.0', node:'24.14.0'
});
const hashes = {
  "rustc.target.aarch64-apple-darwin": "6d2cf6164bef00ff3d2c37ca0a0658ffb7c9c3178882a72d78e35abeba888860",
  "cargo.target.aarch64-apple-darwin": "545517d16ac76789aa6ce801cbc3eeecc9acaf43f3ccb63148c3577f2bb4b8d3",
  "rust-std.target.aarch64-apple-darwin": "1f729f8ba21725618ab894f14cc38f01470f1d15ea76a81fac2da63291bed75c",
  "rustc.target.x86_64-apple-darwin": "04f3acf7ddfb998fa2713226fd8528e6157b9030f9a6ac6678133d82d5c099f9",
  "cargo.target.x86_64-apple-darwin": "81fabf0d783af844c7dd74dfe10d0302dd063775789a914f29b33e3d46ee1cf0",
  "rust-std.target.x86_64-apple-darwin": "09780642e83b12085500ea78dcb46112a546467352cc4a4dd229f22e03d4a5f0",
  "rustc.target.x86_64-unknown-linux-gnu": "b42c254e1349df86bd40bc28fdf386172a1a46f2eeabe3c7a08a75cf1fb60e27",
  "cargo.target.x86_64-unknown-linux-gnu": "99fc10be2aeedf2c23a484f217bfa76458494495a0eee33e280d3616bb08282d",
  "rust-std.target.x86_64-unknown-linux-gnu": "2719470dcd78b3f97d78b978c8f85a1a58d84ff11b62558294621c01bca34d49",
  "rust-std.target.aarch64-linux-android": "4242201d4af96fabfad9347d8bb8af400c08b0c0f36707b89adba7b537c0e376"
};
export function rustDistributions() {
  const host = ({'darwin-arm64':'aarch64-apple-darwin','darwin-x64':'x86_64-apple-darwin',
    'linux-x64':'x86_64-unknown-linux-gnu'})[process.platform+'-'+process.arch];
  if (!host) throw Error('Unsupported managed Rust host');
  return ['rustc','cargo','rust-std','rust-std'].map((name,i)=>{
    const target=i===3?nativeAndroid.target:host;
    const file=name+'-'+nativeAndroid.rust+'-'+target;
    return {id:file,license:'rust-license',resolutionStatus:'resolved',
      canonicalLocator:'https://static.rust-lang.org/dist/2025-08-07/'+file+'.tar.xz',
      integrity:'sha256:'+hashes[name+'.target.'+target]};
  });
}
