# Target Registry Kit

Register explicit target providers and reject collisions.

- Domain: `n:build:target`
- Runtime composition: prohibited
- Project mutation: prohibited

Device declarations are validated by `defineBuildDeviceProfile`. Registry instances
accept `deviceProfiles`, expose `listDeviceProfiles()`, `resolveDeviceProfiles(ids,
{target,architecture})` and `matchDevice(resolution,{model,architecture})`.
Resolution sorts selections, unions list requirements, rejects scalar conflicts,
and returns a content integrity bound to the complete profile declarations.
These are build-time compatibility declarations, never hardware qualification.
Android XR defaults cover Quest Pro, Quest 3, Quest 3S and an unqualified Lepton
profile. Frame model identifiers are deliberately empty until observed. The Linux
ARM64 declaration does not register or prove an executable platform provider.
Execution profiles such as strict-native remain independent.
